import PageTitle from '@/components/PageTitle'
import { Award, ShieldCheck, ShoppingBag, Store, Truck, Users } from 'lucide-react'
import Link from 'next/link'
import React from 'react'

const FEATURES = [
    {
        icon: Store,
        title: 'Multi-Vendor Marketplace',
        description: 'Independent gadget vendors can launch their own storefront, manage inventory, and track orders in one unified platform.',
    },
    {
        icon: ShieldCheck,
        title: 'Secure Checkout & Razorpay Test',
        description: 'Flexible payment options including Card (Debit/Credit), Cash on Delivery (COD), and Online UPI / NetBanking.',
    },
    {
        icon: Truck,
        title: 'Fast & Reliable Delivery',
        description: 'Free shipping on qualifying orders above $50 with real-time order status tracking from placement to delivery.',
    },
    {
        icon: Award,
        title: 'Verified Quality Gadgets',
        description: 'Curated smartphones, smartwatches, earphones, laptops, and accessories backed by customer ratings and reviews.',
    },
]

export default function AboutPage() {
    return (
        <div className="min-h-screen mx-6 text-slate-800 pb-20">
            <div className="max-w-7xl mx-auto">
                <PageTitle heading="About GoCart" text="Gadgets you'll love. Prices you'll trust." linkText="Explore Shop" path="/shop" />

                <div className="grid md:grid-cols-2 gap-10 items-center bg-slate-50 border border-slate-200 rounded-3xl p-8 sm:p-12 my-8">
                    <div className="space-y-4">
                        <span className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-green-100 text-green-700">
                            Our Mission
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-semibold text-slate-800 leading-tight">
                            Connecting smart tech lovers with trusted independent stores.
                        </h2>
                        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            GoCart is a modern multi-vendor e-commerce platform built for electronics and everyday gadgets. Whether you are shopping for the latest smartwatch or launching your own vendor store, GoCart gives buyers and sellers a seamless, transparent experience.
                        </p>
                        <div className="flex flex-wrap gap-3 pt-2">
                            <Link
                                href="/shop"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-slate-900 transition"
                            >
                                <ShoppingBag size={16} /> Start Shopping
                            </Link>
                            <Link
                                href="/create-store"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-white transition"
                            >
                                <Store size={16} /> Become a Vendor
                            </Link>
                            <Link
                                href="/fde"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#072654] text-white text-sm font-medium hover:bg-[#0b3575] transition"
                            >
                                <ShieldCheck size={16} /> FDE Course Console
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
                            <Users className="mx-auto text-green-600 mb-2" size={28} />
                            <p className="text-2xl font-bold text-slate-800">10K+</p>
                            <p className="text-xs text-slate-500 mt-1">Happy Customers</p>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
                            <Store className="mx-auto text-indigo-600 mb-2" size={28} />
                            <p className="text-2xl font-bold text-slate-800">150+</p>
                            <p className="text-xs text-slate-500 mt-1">Verified Vendors</p>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
                            <ShoppingBag className="mx-auto text-amber-500 mb-2" size={28} />
                            <p className="text-2xl font-bold text-slate-800">2,500+</p>
                            <p className="text-xs text-slate-500 mt-1">Curated Gadgets</p>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
                            <ShieldCheck className="mx-auto text-emerald-600 mb-2" size={28} />
                            <p className="text-2xl font-bold text-slate-800">100%</p>
                            <p className="text-xs text-slate-500 mt-1">Buyer Protection</p>
                        </div>
                    </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
                    {FEATURES.map((item) => {
                        const Icon = item.icon
                        return (
                            <div key={item.title} className="border border-slate-200 rounded-2xl p-6 bg-white hover:shadow-sm transition">
                                <div className="size-11 rounded-xl bg-green-50 text-green-600 flex items-center justify-center mb-4">
                                    <Icon size={22} />
                                </div>
                                <h3 className="font-semibold text-slate-800 mb-2">{item.title}</h3>
                                <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
