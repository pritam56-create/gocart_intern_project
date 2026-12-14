import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const userId = searchParams.get('userId')

        const addresses = await prisma.address.findMany({
            where: userId ? { userId } : undefined,
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json({ ok: true, addresses })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { userId = 'user_demo_1', name, email, street, city, state, zip, country, phone } = body

        if (!name || !email || !street || !city || !state || !zip || !country || !phone) {
            return NextResponse.json({ ok: false, error: 'All address fields are required' }, { status: 400 })
        }

        await prisma.user.upsert({
            where: { id: userId },
            update: {},
            create: { id: userId, name, email, image: '', cart: {} },
        })

        const address = await prisma.address.create({
            data: { userId, name, email, street, city, state, zip: String(zip), country, phone },
        })
        return NextResponse.json({ ok: true, address }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
