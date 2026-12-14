import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_request, { params }) {
    try {
        const { id } = await params
        const product = await prisma.product.findUnique({
            where: { id },
            include: { store: true, rating: { include: { user: true } } },
        })
        if (!product) {
            return NextResponse.json({ ok: false, error: 'Product not found' }, { status: 404 })
        }
        return NextResponse.json({ ok: true, product })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function PATCH(request, { params }) {
    try {
        const { id } = await params
        const body = await request.json()
        const product = await prisma.product.update({
            where: { id },
            data: body,
        })
        return NextResponse.json({ ok: true, product })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function DELETE(_request, { params }) {
    try {
        const { id } = await params
        await prisma.product.delete({ where: { id } })
        return NextResponse.json({ ok: true })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
