import { NextResponse } from 'next/server'
import { callGeminiIfConfigured } from '@/lib/ai'

export async function POST(request) {
    try {
        const body = await request.json()
        const { name = '', category = 'Gadgets', price = 49 } = body

        if (!name.trim()) {
            return NextResponse.json({ ok: false, error: 'Product name is required' }, { status: 400 })
        }

        const geminiText = await callGeminiIfConfigured(
            `Write a crisp 1-sentence e-commerce product description (max 24 words, no quotes, no commas if possible) for "${name}" in category "${category}" priced at $${price}.`,
            'You are an e-commerce catalog copywriter. Keep descriptions concise, accurate, and conversion-focused.'
        )

        if (geminiText) {
            return NextResponse.json({
                ok: true,
                engine: 'gemini-2.5-flash',
                description: geminiText.replace(/[\r\n]+/g, ' ').replace(/,/g, ' -').trim(),
            })
        }

        const templates = {
            Watch: `Sleek ${name} featuring AMOLED display - all-day health tracking - and long battery life for everyday wear`,
            Earphones: `Wireless ${name} with rich bass - active noise isolation - and fast-charging pocket case`,
            Headphones: `Studio-grade ${name} delivering immersive spatial audio - plush memory foam cushions - and Bluetooth connectivity`,
            Laptop: `High-performance ${name} engineered for fast multitasking - crisp display clarity - and all-day portability`,
            Accessories: `Durable ${name} built for fast daily charging - universal compatibility - and compact travel convenience`,
        }

        const description =
            templates[category] ||
            `Premium ${name} in ${category} crafted for reliable daily performance - modern design - and great value`

        return NextResponse.json({
            ok: true,
            engine: 'catalog-ai-engine',
            description,
        })
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
