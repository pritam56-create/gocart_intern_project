import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const category = searchParams.get('category')
        const search = searchParams.get('search')
        const storeId = searchParams.get('storeId')

        const where = {}
        if (category) where.category = category
        if (storeId) where.storeId = storeId
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { description: { contains: search } },
                { category: { contains: search } },
            ]
        }

        const products = await prisma.product.findMany({
            where,
            include: { store: true, rating: true },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json({ ok: true, products })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { name, description, mrp, price, images, category, storeId, inStock = true } = body

        if (!name || !price || !category || !storeId) {
            return NextResponse.json(
                { ok: false, error: 'Missing required product fields' },
                { status: 400 }
            )
        }

        const product = await prisma.product.create({
            data: {
                name,
                description: description || '',
                mrp: Number(mrp || price),
                price: Number(price),
                images: images || [],
                category,
                inStock: Boolean(inStock),
                storeId,
            },
        })
        return NextResponse.json({ ok: true, product }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
