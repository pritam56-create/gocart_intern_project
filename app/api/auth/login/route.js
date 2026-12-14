import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request) {
    try {
        const body = await request.json()
        const { id, name, email, image = '' } = body

        if (!email) {
            return NextResponse.json({ ok: false, error: 'Email is required' }, { status: 400 })
        }

        const existing = await prisma.user.findFirst({ where: { email } })
        if (existing) {
            const user = await prisma.user.update({
                where: { id: existing.id },
                data: {
                    name: name || existing.name,
                    image: image || existing.image,
                },
            })
            return NextResponse.json({ ok: true, user })
        }

        const user = await prisma.user.create({
            data: {
                id: id || `user_${Date.now()}`,
                name: name || email.split('@')[0],
                email,
                image,
                cart: {},
            },
        })
        return NextResponse.json({ ok: true, user }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
