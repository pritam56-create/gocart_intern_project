import { NextResponse } from 'next/server'
import { callGeminiIfConfigured } from '@/lib/ai'

export async function POST(request) {
    try {
        const body = await request.json()
        const { question = '', telemetry = null } = body

        if (!question.trim()) {
            return NextResponse.json({ ok: false, error: 'Question is required' }, { status: 400 })
        }

        const systemPrompt =
            'You are a Senior Forward Deployed Engineer (FDE) for GoCart (Next.js 15 + Prisma + MySQL + Razorpay). Give concise, structured, actionable root-cause analysis and exact commands based on the live telemetry provided.'

        const geminiText = await callGeminiIfConfigured(
            `Live Telemetry:\n${JSON.stringify(telemetry, null, 2)}\n\nEngineer Question: ${question}`,
            systemPrompt
        )

        if (geminiText) {
            return NextResponse.json({ ok: true, engine: 'gemini-2.5-flash', answer: geminiText })
        }

        // Intelligent telemetry-aware FDE diagnostic engine (works without API key)
        const q = question.toLowerCase()
        const dbConnected = Boolean(telemetry?.database?.connected)
        const dbLatency = telemetry?.database?.latencyMs ?? 'N/A'
        const productCount = telemetry?.database?.counts?.products ?? 0
        const orderCount = telemetry?.database?.counts?.orders ?? 0
        const rzpConfigured = Boolean(telemetry?.integrations?.razorpay?.configured)

        let answer = ''
        if (q.includes('vercel') || q.includes('cloud') || q.includes('deploy')) {
            answer = [
                '**FDE Deployment Diagnosis (Vercel + MySQL):**',
                `• Local DB status: ${dbConnected ? `Connected (${dbLatency}ms)` : 'Disconnected'}.`,
                '• Root cause on Vercel: Vercel cloud servers cannot reach `localhost:3306`, and `.env` is excluded from GitHub.',
                '• Action plan:',
                '  1. Provision a Cloud MySQL instance (TiDB Cloud / Aiven / Railway).',
                '  2. Import `database/gocart_schema.sql` or run `npx prisma db push`.',
                '  3. Add `DATABASE_URL`, `AUTH_SECRET`, and `NEXT_PUBLIC_CURRENCY_SYMBOL` in Vercel → Settings → Environment Variables, then Redeploy.',
            ].join('\n')
        } else if (q.includes('payment') || q.includes('razorpay') || q.includes('checkout')) {
            answer = [
                '**FDE Payment & Checkout Readiness Audit:**',
                `• Razorpay Mode: ${rzpConfigured ? 'Test/Live API Keys Active' : 'Built-in Sandbox Simulator (ready for demo)'}.`,
                '• Supported channels: Card (Debit/Credit), COD (Cash on Delivery), Online UPI / NetBanking.',
                '• Verification endpoint: `POST /api/payments/verify` (HMAC-SHA256 ready).',
                '• Recommendation: To switch from Sandbox Simulator to official Razorpay Test Popup, set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env` / Vercel.',
            ].join('\n')
        } else if (q.includes('runbook') || q.includes('onboard') || q.includes('client')) {
            answer = [
                '**FDE Client Onboarding Runbook:**',
                '1. Verify `GET /api/health` returns `{"ok":true,"database":"connected"}`.',
                '2. Prepare client product CSV (`name,category,price,mrp,description`).',
                '3. Validate & import via the CSV Bulk Importer in `/fde` (`POST /api/fde/import-products`).',
                '4. Run the 5-endpoint Smoke Test Suite and confirm <200ms API latency.',
                '5. Verify checkout end-to-end using Razorpay Test Card `4111 1111 1111 1111` or UPI `success@razorpay`.',
            ].join('\n')
        } else {
            const score = (dbConnected ? 40 : 15) + (rzpConfigured ? 25 : 20) + 35
            answer = [
                `**FDE Live System Audit (Readiness Score: ${score}/100):**`,
                `• Database (MySQL + Prisma): ${dbConnected ? `Healthy (${dbLatency}ms latency, ${productCount} products, ${orderCount} orders)` : 'Disconnected — check DATABASE_URL in .env'}.`,
                `• Payment Gateway: ${rzpConfigured ? 'Razorpay Keys Active' : 'Razorpay Sandbox Simulator Active'}.`,
                `• Runtime: Node ${telemetry?.runtime?.nodeVersion || 'N/A'}, Heap ${telemetry?.runtime?.heapUsedMb ?? '--'} MB.`,
                '• Next step: Run the **Smoke Tests** button above to verify all API endpoints.',
            ].join('\n')
        }

        return NextResponse.json({ ok: true, engine: 'fde-telemetry-engine', answer })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
