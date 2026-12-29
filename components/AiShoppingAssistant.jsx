'use client'
import { addToCart } from '@/lib/features/cart/cartSlice'
import { Bot, Send, ShoppingCart, Sparkles, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'

const QUICK_PROMPTS = [
    'Watches under $50',
    'Best discounts right now',
    'How do I pay with UPI?',
]

const AiShoppingAssistant = () => {
    const dispatch = useDispatch()
    const products = useSelector((state) => state.product.list)
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'

    const [isOpen, setIsOpen] = useState(false)
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            text: 'Hi! I am GoCart AI. Ask me to find gadgets by budget, compare discounts, or help with checkout & Razorpay.',
            recommendations: [],
        },
    ])

    const sendQuery = async (queryText) => {
        const text = (queryText ?? input).trim()
        if (!text || loading) return

        setInput('')
        setMessages((prev) => [...prev, { role: 'user', text }])
        setLoading(true)

        try {
            const res = await fetch('/api/ai/shop-assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text, products }),
            })
            const data = await res.json()
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    text: data?.reply || 'Here are some suggestions:',
                    recommendations: data?.recommendations || [],
                    engine: data?.engine,
                },
            ])
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    text: 'Sorry, I could not reach the AI service right now.',
                    recommendations: [],
                },
            ])
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {isOpen ? (
                <div className="w-[340px] sm:w-[380px] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[540px]">
                    {/* Header */}
                    <div className="bg-[#072654] text-white px-4 py-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="size-8 rounded-lg bg-[#3395FF] flex items-center justify-center">
                                <Sparkles size={16} />
                            </div>
                            <div>
                                <p className="text-sm font-semibold leading-tight">GoCart AI Assistant</p>
                                <p className="text-[10px] text-blue-200">Smart Product Finder &amp; Support</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-blue-200 hover:text-white p-1"
                            aria-label="Close AI Assistant"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 text-xs">
                        {messages.map((msg, i) => (
                            <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div
                                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 leading-relaxed ${
                                        msg.role === 'user'
                                            ? 'bg-[#072654] text-white'
                                            : 'bg-white border border-slate-200 text-slate-700'
                                    }`}
                                >
                                    {msg.text}
                                </div>

                                {msg.recommendations?.length > 0 && (
                                    <div className="mt-2 w-full space-y-2">
                                        {msg.recommendations.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-2"
                                            >
                                                <Link
                                                    href={`/product/${item.id}`}
                                                    onClick={() => setIsOpen(false)}
                                                    className="flex items-center gap-2 min-w-0 flex-1"
                                                >
                                                    <div className="size-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
                                                        <Image src={item.image} alt={item.name} width={32} height={32} className="h-8 w-auto" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                                                        <p className="text-[11px] text-slate-500">
                                                            {currency}{item.price} <span className="line-through text-slate-400">{currency}{item.mrp}</span>
                                                        </p>
                                                    </div>
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        dispatch(addToCart({ productId: item.id }))
                                                        toast.success(`Added ${item.name} to cart`)
                                                    }}
                                                    className="p-2 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 shrink-0"
                                                    title="Add to Cart"
                                                >
                                                    <ShoppingCart size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="text-[11px] text-slate-400 italic">AI is thinking...</div>
                        )}
                    </div>

                    {/* Quick Prompts */}
                    <div className="px-3 py-2 border-t border-slate-100 bg-white flex gap-1.5 overflow-x-auto">
                        {QUICK_PROMPTS.map((qp) => (
                            <button
                                key={qp}
                                type="button"
                                onClick={() => sendQuery(qp)}
                                className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                            >
                                {qp}
                            </button>
                        ))}
                    </div>

                    {/* Input */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault()
                            sendQuery()
                        }}
                        className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask AI for products or help..."
                            className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2 outline-none focus:border-[#072654]"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="p-2 rounded-lg bg-[#072654] text-white hover:bg-[#0b3575] transition disabled:opacity-60"
                            aria-label="Send message"
                        >
                            <Send size={15} />
                        </button>
                    </form>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#072654] text-white shadow-xl hover:bg-[#0b3575] active:scale-95 transition text-xs font-semibold"
                >
                    <Bot size={18} />
                    <span>Ask GoCart AI</span>
                </button>
            )}
        </div>
    )
}

export default AiShoppingAssistant
