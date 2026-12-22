import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request) {
    try {
        const body = await request.json()
        const { products = [], storeId = 'store_demo_1' } = body

        if (!Array.isArray(products) || products.length === 0) {
            return NextResponse.json({ ok: false, error: 'No valid products provided' }, { status: 400 })
        }

        const normalized = products.map((p, idx) => ({
            id: p.id || `prod_fde_${Date.now()}_${idx}`,
            name: String(p.name || '').trim(),
            description: String(p.description || 'Imported via FDE Onboarding Console').trim(),
            mrp: Number(p.mrp || p.price || 0),
            price: Number(p.price || 0),
            images: Array.isArray(p.images) && p.images.length > 0 ? p.images : ['/favicon.ico'],
            category: String(p.category || 'Gadgets').trim(),
            inStock: p.inStock !== false,
            storeId,
        }))

        let persistedToDb = false
        try {
            await prisma.user.upsert({
                where: { id: 'user_demo_1' },
                update: {},
                create: { id: 'user_demo_1', name: 'GreatStack Demo', email: 'demo@gocart.com', image: '', cart: {} },
            })
            await prisma.store.upsert({
                where: { id: storeId },
                update: {},
                create: {
                    id: storeId,
                    userId: 'user_demo_1',
                    name: 'Happy Shop',
                    description: 'GoCart Store',
                    username: `store_${storeId}`,
                    address: '794 Francisco, 94102',
                    status: 'approved',
                    isActive: true,
                    logo: '',
                    email: 'store@gocart.com',
                    contact: '+1-212-456-7890',
                },
            })

            for (const item of normalized) {
                await prisma.product.upsert({
                    where: { id: item.id },
                    update: {
                        name: item.name,
                        description: item.description,
                        mrp: item.mrp,
                        price: item.price,
                        category: item.category,
                        inStock: item.inStock,
                    },
                    create: item,
                })
            }
            persistedToDb = true
        } catch {
            persistedToDb = false
        }

        return NextResponse.json({
            ok: true,
            persistedToDb,
            importedCount: normalized.length,
            products: normalized,
        })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
