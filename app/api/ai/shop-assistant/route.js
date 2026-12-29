import { NextResponse } from 'next/server'
import { productDummyData } from '@/assets/assets'
import { callGeminiIfConfigured } from '@/lib/ai'
import { prisma } from '@/lib/prisma'

export async function POST(request) {
    try {
        const body = await request.json()
        const { message = '', products = [], history = [], userId = 'user_demo_1' } = body

        if (!message.trim()) {
            return NextResponse.json({ ok: false, error: 'Message is required' }, { status: 400 })
        }

        const catalog = Array.isArray(products) && products.length > 0 ? products : productDummyData
        const q = message.toLowerCase()

        // Order tracking intent
        if (q.includes('order') && (q.includes('where') || q.includes('status') || q.includes('track') || q.includes('my order'))) {
            let latestOrder = null
            try {
                latestOrder = await prisma.order.findFirst({
                    where: { userId },
                    orderBy: { createdAt: 'desc' },
                    include: { payments: true },
                })
            } catch {
                latestOrder = null
            }

            if (latestOrder) {
                return NextResponse.json({
                    ok: true,
                    engine: 'order-intel-agent',
                    reply: `Your latest order (${latestOrder.id}) for $${latestOrder.total} is currently "${latestOrder.status.replace(/_/g, ' ')}" (${latestOrder.paymentMethod}, ${latestOrder.isPaid ? 'Paid' : 'Payment Pending'}).`,
                    recommendations: [],
                    actions: [{ label: 'View My Orders', type: 'navigate', target: '/orders' }],
                })
            }

            return NextResponse.json({
                ok: true,
                engine: 'order-intel-agent',
                reply: 'You can view all your placed orders, live statuses, and downloadable invoices on the Orders page.',
                recommendations: [],
                actions: [{ label: 'Open My Orders', type: 'navigate', target: '/orders' }],
            })
        }

        // Extract budget constraints
        const budgetMatch = q.match(/(?:under|below|less than|max|<)\s*\$?\s*(\d+)/)
        const maxPrice = budgetMatch ? Number(budgetMatch[1]) : null

        // Multi-turn context: include last user message keywords if user says "cheapest", "compare", "those"
        const prevUserText = history
            .filter((h) => h.role === 'user')
            .slice(-1)[0]?.text?.toLowerCase() || ''
        const combinedQuery = (q.includes('compare') || q.includes('cheapest') || q.includes('best') || q.includes('those'))
            ? `${prevUserText} ${q}`
            : q

        const keywords = combinedQuery.split(/\s+/).filter((w) => w.length > 2)
        const scored = catalog
            .filter((p) => (maxPrice !== null ? Number(p.price) <= maxPrice : true))
            .map((p) => {
                const haystack = `${p.name} ${p.category} ${p.description || ''}`.toLowerCase()
                let score = 0
                for (const kw of keywords) {
                    if (haystack.includes(kw)) score += 2
                }
                if (q.includes('discount') || q.includes('deal') || q.includes('offer')) {
                    const discountPct = p.mrp > p.price ? ((p.mrp - p.price) / p.mrp) * 100 : 0
                    score += discountPct / 10
                }
                if (q.includes('cheap') || q.includes('budget') || q.includes('lowest')) {
                    score += 120 / Math.max(1, Number(p.price))
                }
                return { product: p, score }
            })
            .sort((a, b) => b.score - a.score)

        const matchedProducts = scored.filter((s) => s.score > 0).slice(0, 3).map((s) => s.product)
        const topProducts = matchedProducts.length > 0 ? matchedProducts : catalog.slice(0, 3)

        // Build structured comparison if asked
        const isCompare = q.includes('compare') || q.includes('vs') || q.includes('difference')
        const comparison = isCompare && topProducts.length >= 2
            ? topProducts.slice(0, 3).map((p) => ({
                  id: p.id,
                  name: p.name,
                  category: p.category,
                  price: p.price,
                  mrp: p.mrp,
                  savingsPct: p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0,
              }))
            : null

        const catalogSummary = topProducts
            .map((p) => `- ${p.name} (${p.category}): $${p.price} (MRP $${p.mrp})`)
            .join('\n')

        const geminiReply = await callGeminiIfConfigured(
            `User asks: "${message}"\n\nMatching products:\n${catalogSummary}\n\nStore info: Free shipping over $50, coupon NEW20 gives 20% off, payment options: Card (Debit/Credit), COD, Online UPI/NetBanking via Razorpay Test. Answer concisely in 2-3 sentences.`,
            'You are GoCart AI Shopping Concierge. Be helpful, concise, and only reference products from the provided list.',
            history
        )

        let reply = geminiReply
        const actions = []

        if (!reply) {
            if (isCompare && comparison) {
                const bestValue = [...comparison].sort((a, b) => b.savingsPct - a.savingsPct)[0]
                reply = `Here is a side-by-side comparison. ${bestValue.name} gives the highest savings (${bestValue.savingsPct}% OFF).`
            } else if (q.includes('pay') || q.includes('razorpay') || q.includes('upi') || q.includes('cod')) {
                reply = 'GoCart supports Card (Debit/Credit), Cash on Delivery (COD), and Online UPI / NetBanking with Razorpay Test Mode. Apply coupon NEW20 in your Cart for 20% OFF!'
                actions.push({ label: 'Apply NEW20 & Go to Cart', type: 'apply_coupon_cart', code: 'NEW20' })
            } else if (q.includes('coupon') || q.includes('discount') || q.includes('offer')) {
                reply = 'Claim coupon NEW20 for 20% OFF your order! Here are top discounted products:'
                actions.push({ label: 'Apply NEW20 Coupon', type: 'apply_coupon_cart', code: 'NEW20' })
            } else if (matchedProducts.length > 0) {
                reply = `Found ${matchedProducts.length} top match(es)${maxPrice !== null ? ` under $${maxPrice}` : ''}:`
            } else {
                reply = 'Here are top picks from GoCart (tip: ask me to "compare watches" or "find headphones under $100"):'
            }
        }

        return NextResponse.json({
            ok: true,
            engine: geminiReply ? 'gemini-2.5-flash' : 'catalog-rag-agent',
            reply,
            comparison,
            actions,
            recommendations: topProducts.map((p) => ({
                id: p.id,
                name: p.name,
                category: p.category,
                price: p.price,
                mrp: p.mrp,
                image: Array.isArray(p.images) && p.images[0] ? p.images[0] : '/favicon.ico',
            })),
        })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
