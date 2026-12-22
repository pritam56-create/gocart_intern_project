import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const userId = searchParams.get('userId') || 'user_demo_1'

        const items = await prisma.cartItem.findMany({
            where: { userId },
            include: { product: true },
        })

        const cartItems = {}
        let total = 0
        for (const item of items) {
            cartItems[item.productId] = item.quantity
            total += item.quantity
        }
        return NextResponse.json({ ok: true, cartItems, total })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { userId = 'user_demo_1', cartItems = {} } = body

        await prisma.user.upsert({
            where: { id: userId },
            update: {},
            create: { id: userId, name: 'Guest User', email: `${userId}@gocart.com`, image: '', cart: {} },
        })

        await prisma.cartItem.deleteMany({ where: { userId } })

        const entries = Object.entries(cartItems).filter(([, qty]) => Number(qty) > 0)
        for (const [productId, quantity] of entries) {
            const productExists = await prisma.product.findUnique({ where: { id: productId } })
            if (productExists) {
                await prisma.cartItem.create({
                    data: { userId, productId, quantity: Number(quantity) },
                })
            }
        }

        return NextResponse.json({ ok: true })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function DELETE(request) {
    try {
        const { searchParams } = new URL(request.url)
        const userId = searchParams.get('userId') || 'user_demo_1'
        await prisma.cartItem.deleteMany({ where: { userId } })
        return NextResponse.json({ ok: true })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
