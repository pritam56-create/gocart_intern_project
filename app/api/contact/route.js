import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    try {
        const messages = await prisma.contactMessage.findMany({
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json({ ok: true, messages })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const { name, email, subject = '', message } = body

        if (!name || !email || !message) {
            return NextResponse.json({ ok: false, error: 'Name, email, and message are required' }, { status: 400 })
        }

        const saved = await prisma.contactMessage.create({
            data: { name, email, subject, message },
        })
        return NextResponse.json({ ok: true, contactMessage: saved }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
