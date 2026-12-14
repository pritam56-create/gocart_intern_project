'use client'
import { Banknote, CheckCircle2, CreditCard, ShieldCheck, Smartphone, X } from 'lucide-react'
import React from 'react'

const METHOD_META = {
    CARD: {
        title: 'Card (Debit or Credit)',
        subtitle: 'Visa, Mastercard, RuPay, Maestro via Razorpay',
        badge: 'Razorpay Test Gateway',
        icon: CreditCard,
    },
    COD: {
        title: 'COD (Cash on Delivery)',
        subtitle: 'Pay with cash or UPI at the time of delivery',
        badge: 'Pay on Delivery',
        icon: Banknote,
    },
    UPI_NETBANKING: {
        title: 'Online UPI / NetBanking',
        subtitle: 'GPay, PhonePe, Paytm UPI & Major Indian Banks',
        badge: 'Razorpay Test Gateway',
        icon: Smartphone,
    },
}

const RazorpayReviewModal = ({
    isOpen,
    onClose,
    paymentMethod,
    amount,
    currency,
    itemCount,
    address,
    onConfirm,
}) => {
    if (!isOpen) return null

    const meta = METHOD_META[paymentMethod] || METHOD_META.CARD
    const Icon = meta.icon

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Razorpay-style Header */}
                <div className="bg-[#072654] text-white px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="size-8 rounded-lg bg-[#3395FF] flex items-center justify-center font-bold text-sm">
                            R
                        </div>
                        <div>
                            <p className="text-sm font-semibold leading-tight">Razorpay Payment Review</p>
                            <p className="text-[11px] text-blue-200">Confirm your payment type method</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-blue-200 hover:text-white p-1 rounded-lg transition"
                        aria-label="Close review modal"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5 text-slate-700 text-sm">
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3">
                        <div className="p-2.5 rounded-lg bg-white border border-blue-100 text-[#072654] shrink-0">
                            <Icon size={22} />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#072654]">
                                    Selected Payment Type
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                    {meta.badge}
                                </span>
                            </div>
                            <p className="text-base font-semibold text-slate-900 mt-0.5">{meta.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{meta.subtitle}</p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/60">
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>Merchant</span>
                            <span className="font-medium text-slate-800">GoCart Store</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>Items</span>
                            <span className="font-medium text-slate-800">{itemCount} item(s)</span>
                        </div>
                        {address && (
                            <div className="flex justify-between gap-4 text-xs text-slate-500">
                                <span className="shrink-0">Deliver To</span>
                                <span className="font-medium text-slate-800 text-right truncate">
                                    {address.name}, {address.city}, {address.state}
                                </span>
                            </div>
                        )}
                        <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                            <span className="font-medium text-slate-700">Payable Amount</span>
                            <span className="text-lg font-bold text-slate-900">
                                {currency}{Number(amount).toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        <CheckCircle2 size={16} className="shrink-0" />
                        <span>
                            This will be used as your payment method for this order.
                        </span>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-600 text-sm font-medium hover:bg-slate-100 transition"
                    >
                        Change Method
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#072654] text-white text-sm font-semibold hover:bg-[#0b3575] active:scale-[0.99] transition"
                    >
                        <ShieldCheck size={17} />
                        {paymentMethod === 'COD' ? 'Confirm COD Order' : 'Proceed to Razorpay Test'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default RazorpayReviewModal
