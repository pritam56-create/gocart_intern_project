import { NextResponse } from 'next/server'

export async function POST(request) {
    try {
        const body = await request.json()
        const { amount, currency = 'INR' } = body

        const keyId = process.env.RAZORPAY_KEY_ID
        const keySecret = process.env.RAZORPAY_KEY_SECRET
        const amountInSubunits = Math.max(100, Math.round(Number(amount || 1) * 100))

        if (keyId && keySecret && !keyId.includes('your_')) {
            const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64')
            const response = await fetch('https://api.razorpay.com/v1/orders', {
                method: 'POST',
                headers: {
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    amount: amountInSubunits,
                    currency,
                    receipt: `rcpt_${Date.now()}`,
                }),
            })

            const data = await response.json()
            if (response.ok && data?.id) {
                return NextResponse.json({
                    ok: true,
                    mode: 'razorpay_sdk',
                    keyId,
                    order: data,
                })
            }
        }

        // Sandbox fallback when Razorpay API keys are not yet configured in .env
        return NextResponse.json({
            ok: true,
            mode: 'sandbox_fallback',
            keyId: null,
            order: {
                id: `order_test_${Math.random().toString(36).substring(2, 12)}`,
                amount: amountInSubunits,
                currency,
            },
        })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
