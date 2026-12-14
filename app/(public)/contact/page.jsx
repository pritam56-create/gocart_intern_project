'use client'
import PageTitle from '@/components/PageTitle'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import React, { useState } from 'react'
import toast from 'react-hot-toast'

export default function ContactPage() {
    const [form, setForm] = useState({
        name: '',
        email: '',
        subject: '',
        message: '',
    })

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
            toast.error('Please fill in all required fields.')
            return
        }

        try {
            await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            })
        } catch {
            // ignore if DB not connected yet
        }

        try {
            const existing = JSON.parse(localStorage.getItem('gocart_contacts') || '[]')
            existing.push({
                ...form,
                createdAt: new Date().toISOString(),
            })
            localStorage.setItem('gocart_contacts', JSON.stringify(existing))
        } catch {
            // ignore storage errors
        }

        toast.success('Message sent! Our support team will reply soon.')
        setForm({ name: '', email: '', subject: '', message: '' })
    }

    return (
        <div className="min-h-screen mx-6 text-slate-800 pb-20">
            <div className="max-w-7xl mx-auto">
                <PageTitle heading="Contact Us" text="Have a question about an order or vendor account? Reach out to us." linkText="Browse Shop" path="/shop" />

                <div className="grid lg:grid-cols-3 gap-8 mt-8">
                    <div className="space-y-4">
                        <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50/60 flex items-start gap-4">
                            <div className="size-10 rounded-lg bg-green-100 text-green-700 flex items-center justify-center shrink-0">
                                <Mail size={20} />
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-800">Email Support</h3>
                                <p className="text-xs text-slate-500 mt-1">contact@example.com</p>
                                <p className="text-xs text-slate-400 mt-0.5">Replies within 24 hours</p>
                            </div>
                        </div>

                        <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50/60 flex items-start gap-4">
                            <div className="size-10 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                                <Phone size={20} />
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-800">Phone</h3>
                                <p className="text-xs text-slate-500 mt-1">+1-212-456-7890</p>
                                <p className="text-xs text-slate-400 mt-0.5">Mon–Fri, 9am to 6pm</p>
                            </div>
                        </div>

                        <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50/60 flex items-start gap-4">
                            <div className="size-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                <MapPin size={20} />
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-800">Office Address</h3>
                                <p className="text-xs text-slate-500 mt-1">794 Francisco, 94102</p>
                                <p className="text-xs text-slate-400 mt-0.5">San Francisco, CA</p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="lg:col-span-2 border border-slate-200 rounded-2xl p-6 sm:p-8 bg-white space-y-4">
                        <h2 className="text-xl font-semibold text-slate-800">Send us a Message</h2>
                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="John Doe"
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-600"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Email Address *</label>
                                <input
                                    type="email"
                                    required
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    placeholder="john@example.com"
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-600"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                            <input
                                type="text"
                                value={form.subject}
                                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                                placeholder="Order inquiry, store partnership, or feedback"
                                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-600"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Message *</label>
                            <textarea
                                rows={5}
                                required
                                value={form.message}
                                onChange={(e) => setForm({ ...form, message: e.target.value })}
                                placeholder="Write your message here..."
                                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-600 resize-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium px-6 py-3 rounded-lg active:scale-95 transition"
                        >
                            <Send size={16} /> Send Message
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}
