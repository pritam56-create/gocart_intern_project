import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const productId = searchParams.get('productId')
        const userId = searchParams.get('userId')

        const where = {}
        if (productId) where.productId = productId
        if (userId) where.userId = userId

        const ratings = await prisma.rating.findMany({
            where,
            include: { user: true },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json({ ok: true, ratings })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { userId = 'user_demo_1', productId, orderId, rating, review } = body

        if (!productId || !orderId || !rating) {
            return NextResponse.json({ ok: false, error: 'productId, orderId, and rating are required' }, { status: 400 })
        }

        const saved = await prisma.rating.upsert({
            where: {
                userId_productId_orderId: { userId, productId, orderId },
            },
            update: { rating: Number(rating), review: review || '' },
            create: {
                userId,
                productId,
                orderId,
                rating: Number(rating),
                review: review || '',
            },
        })

        return NextResponse.json({ ok: true, rating: saved }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
