import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    const start = Date.now()
    let dbStatus = {
        connected: false,
        latencyMs: 0,
        error: null,
        counts: null,
    }

    try {
        await prisma.$queryRaw`SELECT 1`
        const [users, stores, products, orders, payments] = await Promise.all([
            prisma.user.count(),
            prisma.store.count(),
            prisma.product.count(),
            prisma.order.count(),
            prisma.payment.count(),
        ])
        dbStatus = {
            connected: true,
            latencyMs: Date.now() - start,
            error: null,
            counts: { users, stores, products, orders, payments },
        }
    } catch (err) {
        dbStatus = {
            connected: false,
            latencyMs: Date.now() - start,
            error: err.message,
            counts: null,
        }
    }

    const razorpayConfigured = Boolean(
        process.env.RAZORPAY_KEY_ID &&
        process.env.RAZORPAY_KEY_SECRET &&
        !process.env.RAZORPAY_KEY_ID.includes('your_')
    )

    const mem = process.memoryUsage()

    return NextResponse.json({
        ok: true,
        timestamp: new Date().toISOString(),
        database: dbStatus,
        integrations: {
            razorpay: {
                mode: razorpayConfigured ? 'RAZORPAY_KEYS_CONFIGURED' : 'SANDBOX_SIMULATOR',
                configured: razorpayConfigured,
            },
            auth: {
                secretConfigured: Boolean(process.env.AUTH_SECRET),
                mode: process.env.AUTH_SECRET ? 'ENV_SECRET' : 'DEV_FALLBACK_SECRET',
            },
            currency: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$',
        },
        runtime: {
            nodeVersion: process.version,
            platform: process.platform,
            uptimeSeconds: Math.round(process.uptime()),
            rssMb: Math.round(mem.rss / 1024 / 1024),
            heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
        },
    })
}
