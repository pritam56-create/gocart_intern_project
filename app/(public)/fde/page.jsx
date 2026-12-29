'use client'
import PageTitle from '@/components/PageTitle'
import { setProduct } from '@/lib/features/product/productSlice'
import {
    Activity,
    Bot,
    CheckCircle2,
    Cpu,
    Database,
    FileSpreadsheet,
    Play,
    RefreshCw,
    Send,
    ShieldCheck,
    Sliders,
    Sparkles,
    Upload,
    XCircle,
} from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'

const FDE_COURSE_MODULES = [
    {
        module: 'Module 1: Deployment & DB Integration',
        appliedIn: 'MySQL + Prisma ORM, /api/health, and /api/fde/status latency & row-count telemetry',
    },
    {
        module: 'Module 2: Client Data Onboarding',
        appliedIn: 'CSV Bulk Catalog Importer with schema validation & one-click storefront sync',
    },
    {
        module: 'Module 3: Payment & Gateway Readiness',
        appliedIn: 'Card / COD / UPI-NetBanking checkout + Razorpay Test SDK & signature verification',
    },
    {
        module: 'Module 4: Observability & Smoke Testing',
        appliedIn: 'Automated API smoke test runner measuring HTTP status & response time (ms)',
    },
    {
        module: 'Module 5: Runtime Feature Flags',
        appliedIn: 'Zero-redeploy toggles for payment methods and promotional banners',
    },
]

const SAMPLE_CSV = `name,category,price,mrp,description
Smart Fitness Band Pro,Watch,49,79,Waterproof AMOLED fitness tracker imported during client onboarding
Noise Canceling Earbuds X2,Earphones,69,99,Active noise cancellation with 30-hour battery case
USB-C 65W GaN Charger,Accessories,29,45,Compact multi-port fast charger for laptops and phones`

const SMOKE_ENDPOINTS = [
    { name: 'Database Health', url: '/api/health', method: 'GET' },
    { name: 'Products API', url: '/api/products', method: 'GET' },
    { name: 'Coupons API', url: '/api/coupons', method: 'GET' },
    {
        name: 'Razorpay Order API',
        url: '/api/payments/create-order',
        method: 'POST',
        body: { amount: 49 },
    },
    { name: 'Auth Session API', url: '/api/auth/me', method: 'GET', accept401: true },
]

export default function FdeConsolePage() {
    const dispatch = useDispatch()
    const currentProducts = useSelector((state) => state.product.list)

    const [statusData, setStatusData] = useState(null)
    const [loadingStatus, setLoadingStatus] = useState(true)

    const [smokeResults, setSmokeResults] = useState([])
    const [runningSmoke, setRunningSmoke] = useState(false)

    const [csvText, setCsvText] = useState(SAMPLE_CSV)
    const [importing, setImporting] = useState(false)
    const [enriching, setEnriching] = useState(false)

    const [copilotQuestion, setCopilotQuestion] = useState('Audit my deployment & checkout readiness')
    const [copilotThread, setCopilotThread] = useState([])
    const [askingCopilot, setAskingCopilot] = useState(false)

    const [flags, setFlags] = useState({
        enableRazorpayTest: true,
        enableCOD: true,
        enableUpiNetbanking: true,
        enablePromoBanner: true,
    })

    const fetchStatus = async () => {
        setLoadingStatus(true)
        try {
            const res = await fetch('/api/fde/status')
            const data = await res.json()
            setStatusData(data)
        } catch {
            toast.error('Failed to load FDE telemetry')
        } finally {
            setLoadingStatus(false)
        }
    }

    useEffect(() => {
        fetchStatus()
        try {
            const savedFlags = JSON.parse(localStorage.getItem('gocart_fde_flags') || 'null')
            if (savedFlags) setFlags(savedFlags)
        } catch {
            // ignore
        }
    }, [])

    const toggleFlag = (key) => {
        const updated = { ...flags, [key]: !flags[key] }
        setFlags(updated)
        try {
            localStorage.setItem('gocart_fde_flags', JSON.stringify(updated))
        } catch {
            // ignore
        }
        toast.success(`Updated flag: ${key} = ${updated[key]}`)
    }

    const runSmokeTests = async () => {
        setRunningSmoke(true)
        const results = []
        for (const ep of SMOKE_ENDPOINTS) {
            const t0 = performance.now()
            try {
                const res = await fetch(ep.url, {
                    method: ep.method,
                    headers: ep.body ? { 'Content-Type': 'application/json' } : undefined,
                    body: ep.body ? JSON.stringify(ep.body) : undefined,
                })
                const ms = Math.round(performance.now() - t0)
                const passed = res.ok || (ep.accept401 && res.status === 401)
                results.push({
                    name: ep.name,
                    url: ep.url,
                    status: res.status,
                    ms,
                    passed,
                })
            } catch {
                results.push({
                    name: ep.name,
                    url: ep.url,
                    status: 'ERR',
                    ms: Math.round(performance.now() - t0),
                    passed: false,
                })
            }
        }
        setSmokeResults(results)
        setRunningSmoke(false)
        const passCount = results.filter((r) => r.passed).length
        toast.success(`Smoke tests finished: ${passCount}/${results.length} passed`)
    }

    const parsedCsvRows = useMemo(() => {
        const lines = csvText
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
        if (lines.length < 2) return []

        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
        return lines.slice(1).map((line, index) => {
            const cols = line.split(',').map((c) => c.trim())
            const row = {}
            headers.forEach((h, i) => {
                row[h] = cols[i] || ''
            })
            const price = Number(row.price)
            const mrp = Number(row.mrp || row.price)
            const valid = Boolean(row.name && row.category && !Number.isNaN(price) && price > 0)
            return {
                rowNum: index + 1,
                name: row.name,
                category: row.category,
                price: Number.isNaN(price) ? 0 : price,
                mrp: Number.isNaN(mrp) ? 0 : mrp,
                description: row.description || 'Imported via FDE Onboarding Console',
                valid,
            }
        })
    }, [csvText])

    const handleBulkImport = async () => {
        const validRows = parsedCsvRows.filter((r) => r.valid)
        if (validRows.length === 0) {
            toast.error('No valid CSV rows to import')
            return
        }

        setImporting(true)
        try {
            const res = await fetch('/api/fde/import-products', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ products: validRows }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data?.error || 'Import failed')

            // Merge imported products into Redux storefront state immediately
            const existingIds = new Set(currentProducts.map((p) => p.id))
            const newProducts = (data.products || []).filter((p) => !existingIds.has(p.id))
            dispatch(setProduct([...newProducts, ...currentProducts]))

            toast.success(
                `Imported ${data.importedCount} products (${data.persistedToDb ? 'Saved to MySQL + Storefront' : 'Loaded to Storefront'})`
            )
            fetchStatus()
        } catch (err) {
            toast.error(err.message)
        } finally {
            setImporting(false)
        }
    }

    const handleAiEnrichCsv = async () => {
        if (parsedCsvRows.length === 0) {
            toast.error('Add at least 1 product row in CSV first')
            return
        }
        setEnriching(true)
        try {
            const enrichedLines = ['name,category,price,mrp,description']
            for (const row of parsedCsvRows) {
                const res = await fetch('/api/ai/enrich-product', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: row.name, category: row.category, price: row.price }),
                })
                const data = await res.json()
                const desc = data?.description || row.description
                enrichedLines.push(`${row.name},${row.category},${row.price},${row.mrp},${desc}`)
            }
            setCsvText(enrichedLines.join('\n'))
            toast.success('AI enriched all CSV product descriptions!')
        } catch {
            toast.error('Failed to enrich CSV descriptions')
        } finally {
            setEnriching(false)
        }
    }

    const handleAskCopilot = async (customQ) => {
        const q = (customQ ?? copilotQuestion).trim()
        if (!q || askingCopilot) return
        setAskingCopilot(true)
        const historySnapshot = copilotThread.map((m) => ({ role: m.role, text: m.text }))
        setCopilotThread((prev) => [...prev, { role: 'user', text: q }])
        if (!customQ) setCopilotQuestion('')

        try {
            const res = await fetch('/api/ai/fde-copilot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: q, telemetry: statusData, history: historySnapshot }),
            })
            const data = await res.json()
            setCopilotThread((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    text: data?.answer || 'No response',
                    engine: data?.engine || '',
                    suggestedActions: data?.suggestedActions || [],
                },
            ])
        } catch {
            toast.error('AI Copilot request failed')
        } finally {
            setAskingCopilot(false)
        }
    }

    const handleCopilotAction = (action) => {
        if (action === 'run_smoke') runSmokeTests()
        else if (action === 'refresh_status') fetchStatus()
        else if (action === 'ai_enrich') handleAiEnrichCsv()
    }

    return (
        <div className="min-h-screen mx-6 text-slate-800 pb-20">
            <div className="max-w-7xl mx-auto">
                <PageTitle
                    heading="FDE Deployment Console"
                    text="Forward Deployment Engineer (FDE) Course Project — live integration health, smoke tests, client CSV onboarding, and runtime feature flags."
                    linkText="Back to Shop"
                    path="/shop"
                />

                {/* FDE Course Showcase Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-[#072654] to-[#134691] text-white p-6 mb-8">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                        <div>
                            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-400/20 text-blue-100 border border-blue-300/30 mb-2">
                                Forward Deployment Engineer (FDE) Course Showcase
                            </span>
                            <h2 className="text-lg sm:text-xl font-semibold">GoCart Production Deployment &amp; Client Onboarding Architecture</h2>
                        </div>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        {FDE_COURSE_MODULES.map((item) => (
                            <div key={item.module} className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                                <p className="text-xs font-semibold text-blue-100">{item.module}</p>
                                <p className="text-[11px] text-blue-50/90 mt-1 leading-relaxed">{item.appliedIn}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Top Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <Activity size={16} className="text-green-600" />
                        <span>Environment: <strong className="text-slate-700">Production / Local</strong></span>
                        {statusData?.timestamp && (
                            <span>&bull; Last checked: {new Date(statusData.timestamp).toLocaleTimeString()}</span>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={fetchStatus}
                            disabled={loadingStatus}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                        >
                            <RefreshCw size={14} className={loadingStatus ? 'animate-spin' : ''} /> Refresh Telemetry
                        </button>
                        <button
                            type="button"
                            onClick={runSmokeTests}
                            disabled={runningSmoke}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#072654] text-white text-xs font-semibold hover:bg-[#0b3575] transition"
                        >
                            <Play size={14} /> {runningSmoke ? 'Running Smoke Tests...' : 'Run Smoke Tests'}
                        </button>
                    </div>
                </div>

                {/* Section 1: Integration & Runtime Telemetry Cards */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div className="border border-slate-200 rounded-2xl p-5 bg-white">
                        <div className="flex items-center justify-between mb-3">
                            <Database size={20} className="text-indigo-600" />
                            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusData?.database?.connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                                {statusData?.database?.connected ? 'Connected' : 'Fallback Mode'}
                            </span>
                        </div>
                        <p className="font-semibold text-slate-800 text-sm">MySQL + Prisma</p>
                        <p className="text-xs text-slate-500 mt-1">
                            {statusData?.database?.connected
                                ? `Latency: ${statusData.database.latencyMs}ms • Products: ${statusData.database.counts?.products ?? 0}`
                                : 'Waiting for live DATABASE_URL in .env'}
                        </p>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-5 bg-white">
                        <div className="flex items-center justify-between mb-3">
                            <ShieldCheck size={20} className="text-blue-600" />
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                {statusData?.integrations?.razorpay?.configured ? 'Test Keys Active' : 'Sandbox Simulator'}
                            </span>
                        </div>
                        <p className="font-semibold text-slate-800 text-sm">Razorpay Payment</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Card, COD &amp; UPI/NetBanking verified via /api/payments
                        </p>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-5 bg-white">
                        <div className="flex items-center justify-between mb-3">
                            <Sliders size={20} className="text-emerald-600" />
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                {statusData?.integrations?.auth?.mode || 'HMAC Signed'}
                            </span>
                        </div>
                        <p className="font-semibold text-slate-800 text-sm">Session Auth</p>
                        <p className="text-xs text-slate-500 mt-1">
                            scrypt password hashing + HttpOnly session cookie
                        </p>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-5 bg-white">
                        <div className="flex items-center justify-between mb-3">
                            <Cpu size={20} className="text-slate-600" />
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                {statusData?.runtime?.nodeVersion || 'Node.js'}
                            </span>
                        </div>
                        <p className="font-semibold text-slate-800 text-sm">Runtime Telemetry</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Heap: {statusData?.runtime?.heapUsedMb ?? '--'} MB &bull; Uptime: {statusData?.runtime?.uptimeSeconds ?? '--'}s
                        </p>
                    </div>
                </div>

                {/* Section 2: Smoke Test Results (when run) */}
                {smokeResults.length > 0 && (
                    <div className="border border-slate-200 rounded-2xl p-6 bg-white mb-8">
                        <h2 className="text-base font-semibold text-slate-800 mb-4">API &amp; Integration Smoke Test Results</h2>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                            {smokeResults.map((r) => (
                                <div key={r.name} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-xs font-semibold text-slate-700">{r.name}</span>
                                        {r.passed ? (
                                            <CheckCircle2 size={16} className="text-emerald-600" />
                                        ) : (
                                            <XCircle size={16} className="text-red-500" />
                                        )}
                                    </div>
                                    <p className="text-[11px] font-mono text-slate-500 truncate">{r.url}</p>
                                    <p className="text-[11px] text-slate-600 mt-1.5">
                                        HTTP <strong>{r.status}</strong> &bull; {r.ms}ms
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Section 3: Client Catalog Onboarding (CSV Bulk Importer) + Feature Flags */}
                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 border border-slate-200 rounded-2xl p-6 bg-white space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                                <FileSpreadsheet size={20} className="text-[#072654]" />
                                <div>
                                    <h2 className="text-base font-semibold text-slate-800">Client Catalog Onboarding (CSV Bulk Import)</h2>
                                    <p className="text-xs text-slate-500">Validate and onboard client product catalogs directly into GoCart</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCsvText(SAMPLE_CSV)}
                                className="text-xs font-semibold text-indigo-600 hover:underline"
                            >
                                Reset Sample CSV
                            </button>
                        </div>

                        <textarea
                            rows={5}
                            value={csvText}
                            onChange={(e) => setCsvText(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs outline-none focus:border-[#072654]"
                        />

                        {parsedCsvRows.length > 0 && (
                            <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 text-slate-600">
                                        <tr>
                                            <th className="px-3 py-2">#</th>
                                            <th className="px-3 py-2">Product Name</th>
                                            <th className="px-3 py-2">Category</th>
                                            <th className="px-3 py-2">Price</th>
                                            <th className="px-3 py-2">Schema</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {parsedCsvRows.map((row) => (
                                            <tr key={row.rowNum}>
                                                <td className="px-3 py-2 text-slate-400">{row.rowNum}</td>
                                                <td className="px-3 py-2 font-medium text-slate-800">{row.name || '—'}</td>
                                                <td className="px-3 py-2">{row.category || '—'}</td>
                                                <td className="px-3 py-2">${row.price}</td>
                                                <td className="px-3 py-2">
                                                    {row.valid ? (
                                                        <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-semibold">Valid</span>
                                                    ) : (
                                                        <span className="text-red-700 bg-red-100 px-2 py-0.5 rounded-full font-semibold">Invalid</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={handleBulkImport}
                                disabled={importing}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#072654] text-white text-xs font-semibold hover:bg-[#0b3575] transition disabled:opacity-60"
                            >
                                <Upload size={15} /> {importing ? 'Importing...' : `Import ${parsedCsvRows.filter((r) => r.valid).length} Valid Products to Storefront`}
                            </button>
                            <button
                                type="button"
                                onClick={handleAiEnrichCsv}
                                disabled={enriching}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition disabled:opacity-60"
                            >
                                <Sparkles size={14} /> {enriching ? 'Enriching...' : 'AI Enrich Descriptions'}
                            </button>
                        </div>
                    </div>

                    {/* Runtime Feature Flags */}
                    <div className="border border-slate-200 rounded-2xl p-6 bg-white space-y-4">
                        <div className="flex items-center gap-2">
                            <Sliders size={18} className="text-[#072654]" />
                            <div>
                                <h2 className="text-base font-semibold text-slate-800">Runtime Feature Flags</h2>
                                <p className="text-xs text-slate-500">Toggle deployment capabilities without redeploying</p>
                            </div>
                        </div>

                        <div className="space-y-3 pt-1">
                            {[
                                { key: 'enableRazorpayTest', label: 'Razorpay Test Checkout' },
                                { key: 'enableCOD', label: 'Cash on Delivery (COD)' },
                                { key: 'enableUpiNetbanking', label: 'Online UPI / NetBanking' },
                                { key: 'enablePromoBanner', label: 'Top 20% OFF Promo Banner' },
                            ].map((item) => (
                                <div key={item.key} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                                    <span className="text-xs font-medium text-slate-700">{item.label}</span>
                                    <button
                                        type="button"
                                        onClick={() => toggleFlag(item.key)}
                                        className={`w-11 h-6 rounded-full transition relative ${flags[item.key] ? 'bg-green-500' : 'bg-slate-300'}`}
                                    >
                                        <span
                                            className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${flags[item.key] ? 'left-5.5' : 'left-0.5'}`}
                                        />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Section 4: AI FDE Incident & Deployment Copilot */}
                <div className="mt-8 border border-slate-200 rounded-2xl p-6 bg-white space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="size-9 rounded-xl bg-[#072654] text-white flex items-center justify-center">
                                <Bot size={18} />
                            </div>
                            <div>
                                <h2 className="text-base font-semibold text-slate-800">AI FDE Incident &amp; Deployment Copilot</h2>
                                <p className="text-xs text-slate-500">Multi-turn live DB &amp; integration diagnostics with one-click remediation actions</p>
                            </div>
                        </div>
                        {copilotThread.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setCopilotThread([])}
                                className="text-xs text-slate-500 hover:text-slate-700"
                            >
                                Clear Thread
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {[
                            'Audit my deployment & checkout readiness',
                            'Why is Vercel not writing to MySQL?',
                            'Generate client onboarding runbook',
                            'Check Razorpay payment readiness',
                        ].map((preset) => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => {
                                    setCopilotQuestion(preset)
                                    handleAskCopilot(preset)
                                }}
                                className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                            >
                                {preset}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault()
                            handleAskCopilot()
                        }}
                        className="flex gap-2"
                    >
                        <input
                            type="text"
                            value={copilotQuestion}
                            onChange={(e) => setCopilotQuestion(e.target.value)}
                            placeholder="Ask FDE Copilot about deployment, MySQL, Razorpay, or client onboarding..."
                            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-xs outline-none focus:border-[#072654]"
                        />
                        <button
                            type="submit"
                            disabled={askingCopilot}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#072654] text-white text-xs font-semibold hover:bg-[#0b3575] transition disabled:opacity-60"
                        >
                            <Send size={14} /> {askingCopilot ? 'Analyzing...' : 'Ask AI Copilot'}
                        </button>
                    </form>

                    {copilotThread.length > 0 && (
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                            {copilotThread.map((msg, idx) => (
                                <div key={idx} className={`rounded-xl p-4 text-xs ${msg.role === 'user' ? 'bg-[#072654] text-white ml-8' : 'bg-slate-50 border border-slate-200 text-slate-700 mr-4'}`}>
                                    {msg.engine && (
                                        <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 mb-2">
                                            {msg.engine}
                                        </span>
                                    )}
                                    <pre className="whitespace-pre-wrap font-sans leading-relaxed">{msg.text}</pre>
                                    {msg.suggestedActions?.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {msg.suggestedActions.map((sa) => (
                                                <button
                                                    key={sa.action}
                                                    type="button"
                                                    onClick={() => handleCopilotAction(sa.action)}
                                                    className="px-3 py-1.5 rounded-lg bg-[#072654] text-white text-[11px] font-semibold hover:bg-[#0b3575] transition"
                                                >
                                                    {sa.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
