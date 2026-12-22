import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const VALID_STATUSES = ['ORDER_PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED']

export async function PATCH(request, { params }) {
    try {
        const { id } = await params
        const body = await request.json()
        const { status } = body

        if (!VALID_STATUSES.includes(status)) {
            return NextResponse.json({ ok: false, error: 'Invalid order status' }, { status: 400 })
        }

        const order = await prisma.order.update({
            where: { id },
            data: { status },
        })
        return NextResponse.json({ ok: true, order })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
