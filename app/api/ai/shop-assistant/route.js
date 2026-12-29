import { NextResponse } from 'next/server'
import { productDummyData } from '@/assets/assets'
import { callGeminiIfConfigured } from '@/lib/ai'

export async function POST(request) {
    try {
        const body = await request.json()
        const { message = '', products = [] } = body

        if (!message.trim()) {
            return NextResponse.json({ ok: false, error: 'Message is required' }, { status: 400 })
        }

        const catalog = Array.isArray(products) && products.length > 0 ? products : productDummyData
        const q = message.toLowerCase()

        // Extract optional max budget e.g. "under 50" or "below $100"
        const budgetMatch = q.match(/(?:under|below|less than|max|<)\s*\$?\s*(\d+)/)
        const maxPrice = budgetMatch ? Number(budgetMatch[1]) : null

        // Score products against query
        const keywords = q.split(/\s+/).filter((w) => w.length > 2)
        let scored = catalog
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
                if (q.includes('cheap') || q.includes('budget')) {
                    score += 100 / Math.max(1, Number(p.price))
                }
                return { product: p, score }
            })
            .sort((a, b) => b.score - a.score)

        const matchedProducts = scored
            .filter((s) => s.score > 0)
            .slice(0, 3)
            .map((s) => s.product)

        const fallbackProducts = matchedProducts.length > 0 ? matchedProducts : catalog.slice(0, 3)

        // Optional Gemini reply using real catalog context
        const catalogSummary = fallbackProducts
            .map((p) => `- ${p.name} (${p.category}): $${p.price} (MRP $${p.mrp})`)
            .join('\n')

        const geminiReply = await callGeminiIfConfigured(
            `User asks: "${message}"\n\nTop matching products:\n${catalogSummary}\n\nStore info: Free shipping over $50, coupon NEW20 gives 20% off, payment options are Card (Debit/Credit), COD, and Online UPI/NetBanking via Razorpay Test. Answer helpfully in 2-3 short sentences.`,
            'You are GoCart AI Shopping Assistant. Only recommend products from the provided list.'
        )

        let reply = geminiReply
        if (!reply) {
            if (q.includes('pay') || q.includes('razorpay') || q.includes('upi') || q.includes('cod')) {
                reply = 'GoCart supports 3 payment methods on /payment: Card (Debit/Credit), COD (Cash on Delivery), and Online UPI / NetBanking with Razorpay Test Mode. You can also use coupon NEW20 in your Cart for 20% OFF!'
            } else if (q.includes('coupon') || q.includes('discount') || q.includes('offer')) {
                reply = 'Use code NEW20 in your Cart for 20% OFF! Here are top discounted products from our catalog:'
            } else if (matchedProducts.length > 0) {
                reply = `Here are the best matches I found${maxPrice !== null ? ` under $${maxPrice}` : ''}:`
            } else {
                reply = 'Here are some popular gadgets from GoCart you might like (use coupon NEW20 for 20% OFF):'
            }
        }

        return NextResponse.json({
            ok: true,
            engine: geminiReply ? 'gemini-2.5-flash' : 'catalog-rag-engine',
            reply,
            recommendations: fallbackProducts.map((p) => ({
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
