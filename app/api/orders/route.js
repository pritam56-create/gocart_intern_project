import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const userId = searchParams.get('userId')
        const storeId = searchParams.get('storeId')

        const where = {}
        if (userId) where.userId = userId
        if (storeId) where.storeId = storeId

        const orders = await prisma.order.findMany({
            where,
            include: {
                orderItems: { include: { product: true } },
                address: true,
                payments: true,
                store: true,
            },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json({ ok: true, orders })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json()
        const {
            userId = 'user_demo_1',
            userEmail = 'demo@gocart.com',
            userName = 'Guest User',
            storeId = 'store_demo_1',
            items = [],
            total,
            paymentMethod = 'COD', // 'CARD' | 'COD' | 'UPI_NETBANKING'
            gatewayChannel = 'COD',
            razorpayPaymentId = null,
            razorpayOrderId = null,
            isPaid = false,
            coupon = null,
            address = null,
        } = body

        if (!items.length || total === undefined) {
            return NextResponse.json({ ok: false, error: 'Order items and total are required' }, { status: 400 })
        }

        const result = await prisma.$transaction(async (tx) => {
            // Ensure buyer exists
            await tx.user.upsert({
                where: { id: userId },
                update: {},
                create: { id: userId, name: userName, email: userEmail, image: '', cart: {} },
            })

            // Ensure store exists (use a dedicated owner userId so Store.userId @unique never collides)
            const existingStore = await tx.store.findUnique({ where: { id: storeId } })
            if (!existingStore) {
                const ownerId = `owner_${storeId}`
                await tx.user.upsert({
                    where: { id: ownerId },
                    update: {},
                    create: { id: ownerId, name: 'Store Owner', email: `${ownerId}@gocart.com`, image: '', cart: {} },
                })
                await tx.store.create({
                    data: {
                        id: storeId,
                        userId: ownerId,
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
            }

            // Ensure address exists in MySQL (even if Redux passed a dummy id like addr_1)
            let addressId = null
            if (address?.id) {
                const existingAddr = await tx.address.findUnique({ where: { id: address.id } })
                if (existingAddr) addressId = existingAddr.id
            }
            if (!addressId) {
                const createdAddr = await tx.address.create({
                    data: {
                        userId,
                        name: address?.name || userName,
                        email: address?.email || userEmail,
                        street: address?.street || 'Not specified',
                        city: address?.city || 'City',
                        state: address?.state || 'State',
                        zip: String(address?.zip || '000000'),
                        country: address?.country || 'Country',
                        phone: address?.phone || '0000000000',
                    },
                })
                addressId = createdAddr.id
            }

            // Ensure products exist for OrderItem FK
            for (const item of items) {
                await tx.product.upsert({
                    where: { id: item.id },
                    update: {},
                    create: {
                        id: item.id,
                        name: item.name || 'Product',
                        description: item.description || '',
                        mrp: Number(item.mrp || item.price || 0),
                        price: Number(item.price || 0),
                        images: item.images || [],
                        category: item.category || 'General',
                        inStock: true,
                        storeId,
                    },
                })
            }

            const order = await tx.order.create({
                data: {
                    total: Number(total),
                    userId,
                    storeId,
                    addressId,
                    isPaid: Boolean(isPaid),
                    paymentMethod,
                    isCouponUsed: Boolean(coupon),
                    coupon: coupon || {},
                    orderItems: {
                        create: items.map((item) => ({
                            productId: item.id,
                            quantity: Number(item.quantity || 1),
                            price: Number(item.price || 0),
                        })),
                    },
                },
            })

            const payment = await tx.payment.create({
                data: {
                    orderId: order.id,
                    userId,
                    paymentMethod,
                    paymentGateway: paymentMethod === 'COD' ? 'COD' : 'RAZORPAY_TEST',
                    gatewayChannel,
                    razorpayOrderId,
                    razorpayPaymentId,
                    amountPaid: Number(total),
                    currency: 'USD',
                    status: isPaid ? 'SUCCESS' : 'PENDING',
                    paidAt: isPaid ? new Date() : null,
                },
            })

            return { order, payment }
        })

        return NextResponse.json({ ok: true, ...result }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
