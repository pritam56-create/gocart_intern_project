import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    try {
        const subscribers = await prisma.newsletterSubscriber.findMany({
            orderBy: { subscribedAt: 'desc' },
        })
        return NextResponse.json({ ok: true, subscribers })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { email } = body

        if (!email || !email.includes('@')) {
            return NextResponse.json({ ok: false, error: 'Valid email is required' }, { status: 400 })
        }

        const subscriber = await prisma.newsletterSubscriber.upsert({
            where: { email: email.trim().toLowerCase() },
            update: {},
            create: { email: email.trim().toLowerCase() },
        })
        return NextResponse.json({ ok: true, subscriber }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
