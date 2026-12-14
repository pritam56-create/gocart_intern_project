import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const code = searchParams.get('code')

        if (code) {
            const coupon = await prisma.coupon.findUnique({
                where: { code: code.toUpperCase() },
            })
            if (!coupon) {
                return NextResponse.json({ ok: false, error: 'Coupon not found' }, { status: 404 })
            }
            return NextResponse.json({ ok: true, coupon })
        }

        const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })
        return NextResponse.json({ ok: true, coupons })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { code, description, discount, forNewUser = false, forMember = false, isPublic = true, expiresAt } = body

        if (!code || !description || discount === undefined) {
            return NextResponse.json({ ok: false, error: 'Missing required coupon fields' }, { status: 400 })
        }

        const coupon = await prisma.coupon.create({
            data: {
                code: code.toUpperCase(),
                description,
                discount: Number(discount),
                forNewUser: Boolean(forNewUser),
                forMember: Boolean(forMember),
                isPublic: Boolean(isPublic),
                expiresAt: expiresAt ? new Date(expiresAt) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
        })
        return NextResponse.json({ ok: true, coupon }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function DELETE(request) {
    try {
        const { searchParams } = new URL(request.url)
        const code = searchParams.get('code')
        if (!code) {
            return NextResponse.json({ ok: false, error: 'Coupon code is required' }, { status: 400 })
        }
        await prisma.coupon.delete({ where: { code: code.toUpperCase() } })
        return NextResponse.json({ ok: true })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
