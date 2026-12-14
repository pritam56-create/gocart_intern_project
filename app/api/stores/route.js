import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const username = searchParams.get('username')

        if (username) {
            const store = await prisma.store.findUnique({
                where: { username },
                include: { Product: true },
            })
            if (!store) {
                return NextResponse.json({ ok: false, error: 'Store not found' }, { status: 404 })
            }
            return NextResponse.json({ ok: true, store })
        }

        const stores = await prisma.store.findMany({ orderBy: { createdAt: 'desc' } })
        return NextResponse.json({ ok: true, stores })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { userId = 'user_demo_1', name, username, description, address, email, contact, logo = '' } = body

        if (!name || !username || !email || !contact) {
            return NextResponse.json({ ok: false, error: 'Missing required store fields' }, { status: 400 })
        }

        await prisma.user.upsert({
            where: { id: userId },
            update: {},
            create: { id: userId, name, email, image: '', cart: {} },
        })

        const store = await prisma.store.create({
            data: {
                userId,
                name,
                username,
                description: description || '',
                address: address || '',
                email,
                contact,
                logo,
            },
        })
        return NextResponse.json({ ok: true, store }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json()
        const { id, status, isActive } = body
        if (!id) {
            return NextResponse.json({ ok: false, error: 'Store ID is required' }, { status: 400 })
        }
        const data = {}
        if (status !== undefined) data.status = status
        if (isActive !== undefined) data.isActive = Boolean(isActive)

        const store = await prisma.store.update({ where: { id }, data })
        return NextResponse.json({ ok: true, store })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
