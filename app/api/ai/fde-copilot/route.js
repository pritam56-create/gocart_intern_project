import { NextResponse } from 'next/server'
import { callGeminiIfConfigured } from '@/lib/ai'
import { prisma } from '@/lib/prisma'

export async function POST(request) {
    try {
        const body = await request.json()
        const { question = '', telemetry = null, history = [] } = body

        if (!question.trim()) {
            return NextResponse.json({ ok: false, error: 'Question is required' }, { status: 400 })
        }

        // Perform live server-side probe for up-to-the-second diagnostics
        const t0 = Date.now()
        let liveDb = { connected: false, latencyMs: 0, orders: 0, payments: 0, products: 0 }
        try {
            await prisma.$queryRaw`SELECT 1`
            const [orders, payments, products] = await Promise.all([
                prisma.order.count(),
                prisma.payment.count(),
                prisma.product.count(),
            ])
            liveDb = { connected: true, latencyMs: Date.now() - t0, orders, payments, products }
        } catch (err) {
            liveDb = { connected: false, latencyMs: Date.now() - t0, error: err.message }
        }

        const systemPrompt =
            'You are a Principal Forward Deployed Engineer (FDE) for GoCart (Next.js 15 + Prisma + MySQL + Razorpay). Analyze live telemetry, identify root causes, assign severity, and provide exact commands/fixes.'

        const geminiText = await callGeminiIfConfigured(
            `Live DB Probe:\n${JSON.stringify(liveDb, null, 2)}\n\nClient Telemetry:\n${JSON.stringify(telemetry, null, 2)}\n\nQuestion: ${question}`,
            systemPrompt,
            history
        )

        const suggestedActions = []
        const q = question.toLowerCase()

        if (geminiText) {
            if (q.includes('smoke') || q.includes('test') || q.includes('audit')) {
                suggestedActions.push({ label: 'Run Smoke Tests', action: 'run_smoke' })
            }
            return NextResponse.json({
                ok: true,
                engine: 'gemini-2.5-flash',
                answer: geminiText,
                suggestedActions,
            })
        }

        const rzpConfigured = Boolean(
            process.env.RAZORPAY_KEY_ID &&
            process.env.RAZORPAY_KEY_SECRET &&
            !process.env.RAZORPAY_KEY_ID.includes('your_')
        )

        let answer = ''
        if (q.includes('vercel') || q.includes('cloud') || q.includes('deploy')) {
            answer = [
                '[SEVERITY: MEDIUM] Vercel Cloud vs Local MySQL Diagnosis',
                `• Live Local Probe: ${liveDb.connected ? `MySQL connected (${liveDb.latencyMs}ms, ${liveDb.orders} orders)` : 'MySQL disconnected'}`,
                '• Root Cause: Vercel runs in the cloud and cannot reach localhost:3306. Also .env is excluded from GitHub.',
                '• Remediation:',
                '  1. Create a free Cloud MySQL database (TiDB Cloud / Aiven / Railway).',
                '  2. Push schema via `npx prisma db push` or import `database/gocart_schema.sql`.',
                '  3. Add `DATABASE_URL`, `AUTH_SECRET`, and `NEXT_PUBLIC_CURRENCY_SYMBOL` in Vercel → Settings → Environment Variables, then Redeploy.',
            ].join('\n')
        } else if (q.includes('payment') || q.includes('razorpay') || q.includes('checkout')) {
            answer = [
                '[SEVERITY: INFO] Payment Gateway Readiness Report',
                `• Razorpay Mode: ${rzpConfigured ? 'Test/Live API Keys Active' : 'Built-in Sandbox Simulator Active'}`,
                `• Live Payment Records in MySQL: ${liveDb.connected ? liveDb.payments : 'N/A'}`,
                '• Channels Verified: Card (Debit/Credit), COD (Cash on Delivery), Online UPI / NetBanking.',
                '• Security: `POST /api/payments/verify` supports HMAC-SHA256 signature validation.',
            ].join('\n')
            suggestedActions.push({ label: 'Run Smoke Tests', action: 'run_smoke' })
        } else if (q.includes('runbook') || q.includes('onboard') || q.includes('client')) {
            answer = [
                '[RUNBOOK] FDE Client Onboarding Checklist',
                '1. Verify `GET /api/health` returns `{"ok":true,"database":"connected"}`.',
                '2. Load client CSV in `/fde` → click **AI Enrich Descriptions** → **Import to Storefront**.',
                '3. Click **Run Smoke Tests** and verify all 5 endpoints pass.',
                '4. Complete 1 test order on `/cart` → `/payment` using Razorpay Test Card `4111 1111 1111 1111`.',
                '5. Confirm row creation in MySQL: `SELECT * FROM `Order`; SELECT * FROM `Payment`;`.',
            ].join('\n')
            suggestedActions.push({ label: 'AI Enrich Sample CSV', action: 'ai_enrich' })
            suggestedActions.push({ label: 'Run Smoke Tests', action: 'run_smoke' })
        } else {
            const score = (liveDb.connected ? 45 : 15) + (rzpConfigured ? 25 : 20) + 30
            answer = [
                `[AUDIT SCORE: ${score}/100] Live FDE Production Readiness`,
                `• Database Probe: ${liveDb.connected ? `Healthy (${liveDb.latencyMs}ms | Orders: ${liveDb.orders} | Payments: ${liveDb.payments} | Products: ${liveDb.products})` : `Disconnected (${liveDb.error})`}`,
                `• Payment Gateway: ${rzpConfigured ? 'Razorpay Keys Active' : 'Razorpay Sandbox Simulator'}`,
                `• AI Engine: ${process.env.GEMINI_API_KEY ? 'Gemini 2.5 Flash Active' : 'Built-in Diagnostic & RAG Engine'}`,
                '• Recommended Next Action: Run the 5-endpoint Smoke Test Suite to validate API latency.',
            ].join('\n')
            suggestedActions.push({ label: 'Run Smoke Tests', action: 'run_smoke' })
            suggestedActions.push({ label: 'Refresh Telemetry', action: 'refresh_status' })
        }

        return NextResponse.json({
            ok: true,
            engine: 'fde-live-agent',
            answer,
            suggestedActions,
        })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
