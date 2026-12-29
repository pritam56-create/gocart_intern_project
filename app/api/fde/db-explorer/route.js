import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const table = searchParams.get('table') || 'Order'

        let rows = []
        switch (table) {
            case 'Order':
                rows = await prisma.order.findMany({ take: 25, orderBy: { createdAt: 'desc' } })
                break
            case 'Payment':
                rows = await prisma.payment.findMany({ take: 25, orderBy: { createdAt: 'desc' } })
                break
            case 'Product':
                rows = await prisma.product.findMany({ take: 25, orderBy: { createdAt: 'desc' } })
                break
            case 'User':
                rows = await prisma.user.findMany({
                    take: 25,
                    select: { id: true, name: true, email: true, role: true },
                })
                break
            case 'Store':
                rows = await prisma.store.findMany({ take: 25, orderBy: { createdAt: 'desc' } })
                break
            case 'ContactMessage':
                rows = await prisma.contactMessage.findMany({ take: 25, orderBy: { createdAt: 'desc' } })
                break
            case 'NewsletterSubscriber':
                rows = await prisma.newsletterSubscriber.findMany({ take: 25, orderBy: { subscribedAt: 'desc' } })
                break
            default:
                return NextResponse.json({ ok: false, error: 'Unsupported table' }, { status: 400 })
        }

        return NextResponse.json({ ok: true, table, count: rows.length, rows })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message, rows: [] }, { status: 500 })
    }
}
