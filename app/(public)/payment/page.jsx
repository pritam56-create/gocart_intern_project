'use client'
import PageTitle from '@/components/PageTitle'
import RazorpayReviewModal from '@/components/RazorpayReviewModal'
import RazorpayTestModal from '@/components/RazorpayTestModal'
import { clearCart } from '@/lib/features/cart/cartSlice'
import { ArrowLeft, Banknote, CheckCircle2, CreditCard, ShieldCheck, Smartphone } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'

const PAYMENT_OPTIONS = [
    {
        id: 'CARD',
        title: 'Card (Debit or Credit)',
        description: 'Pay securely using Visa, Mastercard, RuPay, or Maestro via Razorpay Test.',
        tag: 'Razorpay Test',
        icon: CreditCard,
    },
    {
        id: 'COD',
        title: 'COD (Cash on Delivery)',
        description: 'Pay with cash or UPI at your doorstep when the order arrives.',
        tag: 'Pay on Delivery',
        icon: Banknote,
    },
    {
        id: 'UPI_NETBANKING',
        title: 'Online UPI / NetBanking',
        description: 'Instant payment via Google Pay, PhonePe, Paytm UPI, or NetBanking.',
        tag: 'Razorpay Test',
        icon: Smartphone,
    },
]

export default function PaymentPage() {
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'
    const router = useRouter()
    const dispatch = useDispatch()

    const { cartItems } = useSelector((state) => state.cart)
    const products = useSelector((state) => state.product.list)

    const [orderData, setOrderData] = useState(null)
    const [selectedMethod, setSelectedMethod] = useState('CARD')
    const [showReviewModal, setShowReviewModal] = useState(false)
    const [showRazorpayModal, setShowRazorpayModal] = useState(false)
    const [fdeFlags, setFdeFlags] = useState({
        enableRazorpayTest: true,
        enableCOD: true,
        enableUpiNetbanking: true,
    })

    useEffect(() => {
        try {
            const savedFlags = JSON.parse(localStorage.getItem('gocart_fde_flags') || 'null')
            if (savedFlags) setFdeFlags(savedFlags)
        } catch {
            // ignore
        }
    }, [])

    useEffect(() => {
        try {
            const saved = sessionStorage.getItem('pendingOrder')
            if (saved) {
                setOrderData(JSON.parse(saved))
                return
            }
        } catch {
            // ignore storage errors
        }

        // Fallback: build from Redux cart if user navigated directly
        const items = []
        let subtotal = 0
        for (const [productId, quantity] of Object.entries(cartItems || {})) {
            const product = products.find((p) => p.id === productId)
            if (product) {
                items.push({ ...product, quantity })
                subtotal += product.price * quantity
            }
        }
        if (items.length > 0) {
            setOrderData({
                items,
                totalPrice: subtotal,
                finalTotal: subtotal,
                coupon: null,
                selectedAddress: null,
            })
        }
    }, [cartItems, products])

    const completeOrder = async (message, extra = {}) => {
        const savedUser = (() => {
            try { return JSON.parse(localStorage.getItem('gocart_user') || 'null') } catch { return null }
        })()

        const localOrder = {
            id: `ord_${Date.now()}`,
            total: orderData?.finalTotal || 0,
            status: 'ORDER_PLACED',
            userId: savedUser?.id || 'user_demo_1',
            user: {
                name: savedUser?.name || orderData?.selectedAddress?.name || 'Guest User',
                email: savedUser?.email || orderData?.selectedAddress?.email || 'demo@gocart.com',
            },
            address: orderData?.selectedAddress || {
                name: savedUser?.name || 'Guest User',
                street: 'Not specified',
                city: 'City',
                state: 'State',
                zip: '000000',
                country: 'Country',
                phone: '0000000000',
            },
            paymentMethod: selectedMethod,
            isPaid: Boolean(extra.isPaid),
            isCouponUsed: Boolean(orderData?.coupon),
            coupon: orderData?.coupon || {},
            createdAt: new Date().toISOString(),
            orderItems: (orderData?.items || []).map((item) => ({
                product: item,
                quantity: item.quantity || 1,
                price: item.price,
            })),
        }

        try {
            const existingOrders = JSON.parse(localStorage.getItem('gocart_orders') || '[]')
            localStorage.setItem('gocart_orders', JSON.stringify([localOrder, ...existingOrders]))
        } catch {
            // ignore
        }

        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: localOrder.userId,
                    userName: localOrder.user.name,
                    userEmail: localOrder.user.email,
                    storeId: orderData?.items?.[0]?.storeId || 'store_demo_1',
                    items: orderData?.items || [],
                    total: localOrder.total,
                    paymentMethod: selectedMethod,
                    gatewayChannel: extra.channel || selectedMethod,
                    razorpayPaymentId: extra.paymentId || null,
                    isPaid: localOrder.isPaid,
                    coupon: orderData?.coupon || null,
                    address: orderData?.selectedAddress || null,
                }),
            })
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}))
                console.error('Order API error:', errData)
            }
        } catch (err) {
            console.error('Order API network error:', err)
        }

        try {
            sessionStorage.removeItem('pendingOrder')
        } catch {
            // ignore
        }
        dispatch(clearCart())
        toast.success(message)
        router.push('/orders')
    }

    const handleConfirmReview = () => {
        setShowReviewModal(false)
        if (selectedMethod === 'COD') {
            completeOrder('Order placed successfully with Cash on Delivery!', {
                channel: 'COD',
                isPaid: false,
            })
        } else {
            setShowRazorpayModal(true)
        }
    }

    const handleRazorpaySuccess = ({ paymentId, method }) => {
        setShowRazorpayModal(false)
        completeOrder(`Payment successful (${paymentId})! Order placed.`, {
            paymentId,
            channel: method,
            isPaid: true,
        })
    }

    if (!orderData || !orderData.items || orderData.items.length === 0) {
        return (
            <div className="min-h-[75vh] mx-6 flex flex-col items-center justify-center text-center text-slate-500 gap-4">
                <h1 className="text-2xl sm:text-3xl font-semibold text-slate-700">No pending order found</h1>
                <p className="text-sm text-slate-400">Add items to your cart and click Place Order to proceed to payment.</p>
                <Link
                    href="/cart"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-slate-900 transition"
                >
                    <ArrowLeft size={16} /> Back to Cart
                </Link>
            </div>
        )
    }

    const itemCount = orderData.items.reduce((acc, item) => acc + (item.quantity || 1), 0)

    return (
        <div className="min-h-screen mx-6 text-slate-800 pb-16">
            <div className="max-w-7xl mx-auto">
                <PageTitle heading="Payment Method" text="Select how you'd like to pay for your order" linkText="Back to cart" path="/cart" />

                <div className="flex items-start justify-between gap-8 max-lg:flex-col">
                    {/* Left: 3 Payment Options */}
                    <div className="w-full max-w-4xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-700">Choose a Payment Option</h2>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#072654] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
                                <ShieldCheck size={14} /> Razorpay Test Mode Enabled
                            </span>
                        </div>

                        <div className="space-y-3">
                            {PAYMENT_OPTIONS.filter((opt) => {
                                if (opt.id === 'CARD') return fdeFlags.enableRazorpayTest !== false
                                if (opt.id === 'COD') return fdeFlags.enableCOD !== false
                                if (opt.id === 'UPI_NETBANKING') return fdeFlags.enableUpiNetbanking !== false
                                return true
                            }).map((option, index) => {
                                const Icon = option.icon
                                const isSelected = selectedMethod === option.id
                                return (
                                    <label
                                        key={option.id}
                                        htmlFor={`pay-${option.id}`}
                                        className={`flex items-start gap-4 p-5 rounded-xl border cursor-pointer transition-all ${
                                            isSelected
                                                ? 'border-[#072654] bg-blue-50/40 shadow-xs'
                                                : 'border-slate-200 bg-white hover:border-slate-300'
                                        }`}
                                    >
                                        <input
                                            id={`pay-${option.id}`}
                                            type="radio"
                                            name="paymentMethod"
                                            checked={isSelected}
                                            onChange={() => setSelectedMethod(option.id)}
                                            className="mt-1.5 accent-[#072654]"
                                        />
                                        <div className={`p-2.5 rounded-lg border shrink-0 ${isSelected ? 'bg-[#072654] text-white border-[#072654]' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                                            <Icon size={22} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <p className="font-semibold text-slate-800">
                                                    {index + 1}. {option.title}
                                                </p>
                                                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                                    option.id === 'COD'
                                                        ? 'bg-emerald-100 text-emerald-700'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}>
                                                    {option.tag}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">{option.description}</p>
                                        </div>
                                    </label>
                                )
                            })}
                        </div>

                        {/* Order Items Preview */}
                        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
                            <h3 className="text-sm font-semibold text-slate-700 mb-3">
                                Order Items ({itemCount})
                            </h3>
                            <div className="divide-y divide-slate-100">
                                {orderData.items.map((item) => (
                                    <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                                        <div className="flex items-center gap-3">
                                            <div className="size-12 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                                                <Image src={item.images[0]} alt={item.name} width={36} height={36} className="h-9 w-auto" />
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-800">{item.name}</p>
                                                <p className="text-xs text-slate-400">Qty: {item.quantity}</p>
                                            </div>
                                        </div>
                                        <p className="font-medium text-slate-700">
                                            {currency}{(item.price * item.quantity).toLocaleString()}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: Payment Summary & Review Trigger */}
                    <div className="w-full max-w-lg lg:max-w-[360px] bg-slate-50/50 border border-slate-200 text-slate-600 text-sm rounded-xl p-7 space-y-4">
                        <h2 className="text-xl font-medium text-slate-700">Order Summary</h2>

                        {orderData.selectedAddress && (
                            <div className="py-3 border-y border-slate-200 text-xs space-y-1">
                                <p className="text-slate-400 uppercase font-semibold">Delivery Address</p>
                                <p className="font-medium text-slate-700">{orderData.selectedAddress.name}</p>
                                <p className="text-slate-500">
                                    {orderData.selectedAddress.street}, {orderData.selectedAddress.city}, {orderData.selectedAddress.state} {orderData.selectedAddress.zip}
                                </p>
                            </div>
                        )}

                        <div className="space-y-2 pb-4 border-b border-slate-200">
                            <div className="flex justify-between">
                                <span className="text-slate-400">Subtotal:</span>
                                <span className="font-medium">{currency}{Number(orderData.totalPrice).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Shipping:</span>
                                <span className="font-medium">Free</span>
                            </div>
                            {orderData.coupon && (
                                <div className="flex justify-between text-emerald-600">
                                    <span>Coupon ({orderData.coupon.code?.toUpperCase()}):</span>
                                    <span>-{currency}{((orderData.coupon.discount / 100) * orderData.totalPrice).toFixed(2)}</span>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-between items-center text-base font-semibold text-slate-800">
                            <span>Total Payable:</span>
                            <span>{currency}{Number(orderData.finalTotal).toLocaleString()}</span>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowReviewModal(true)}
                            className="w-full flex items-center justify-center gap-2 bg-[#072654] text-white py-3 rounded-lg font-semibold hover:bg-[#0b3575] active:scale-[0.99] transition"
                        >
                            <CheckCircle2 size={17} /> Review Payment Method &amp; Pay
                        </button>

                        <p className="text-[11px] text-center text-slate-400">
                            You&apos;ll review your selected payment method in the Razorpay modal before completing payment.
                        </p>
                    </div>
                </div>
            </div>

            {/* Razorpay Payment Method Review Modal */}
            <RazorpayReviewModal
                isOpen={showReviewModal}
                onClose={() => setShowReviewModal(false)}
                paymentMethod={selectedMethod}
                amount={orderData.finalTotal}
                currency={currency}
                itemCount={itemCount}
                address={orderData.selectedAddress}
                onConfirm={handleConfirmReview}
            />

            {/* Razorpay Test Mode Checkout Modal */}
            <RazorpayTestModal
                isOpen={showRazorpayModal}
                onClose={() => setShowRazorpayModal(false)}
                paymentMethod={selectedMethod}
                amount={orderData.finalTotal}
                currency={currency}
                onPaymentSuccess={handleRazorpaySuccess}
            />
        </div>
    )
}
