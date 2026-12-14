import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const orderId = searchParams.get('orderId')
        const userId = searchParams.get('userId')

        const where = {}
        if (orderId) where.orderId = orderId
        if (userId) where.userId = userId

        const payments = await prisma.payment.findMany({
            where,
            include: { order: true },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json({ ok: true, payments })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
