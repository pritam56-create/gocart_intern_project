'use client'
import { AlertCircle, CheckCircle2, CreditCard, Landmark, Loader2, Lock, Smartphone, X } from 'lucide-react'
import React, { useEffect, useState } from 'react'

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank']

const RazorpayTestModal = ({
    isOpen,
    onClose,
    paymentMethod,
    amount,
    currency,
    onPaymentSuccess,
}) => {
    const [activeTab, setActiveTab] = useState('CARD')
    const [upiMode, setUpiMode] = useState('UPI') // 'UPI' | 'NETBANKING'

    // Card test fields
    const [cardNumber, setCardNumber] = useState('')
    const [cardExpiry, setCardExpiry] = useState('')
    const [cardCvv, setCardCvv] = useState('')
    const [cardName, setCardName] = useState('')

    // UPI / NetBanking test fields
    const [upiId, setUpiId] = useState('')
    const [selectedBank, setSelectedBank] = useState(BANKS[0])

    const [status, setStatus] = useState('idle') // 'idle' | 'processing' | 'success' | 'failed'
    const [errorMsg, setErrorMsg] = useState('')
    const [paymentId, setPaymentId] = useState('')

    useEffect(() => {
        if (isOpen) {
            setActiveTab(paymentMethod === 'UPI_NETBANKING' ? 'UPI_NETBANKING' : 'CARD')
            setStatus('idle')
            setErrorMsg('')
            setPaymentId('')
        }
    }, [isOpen, paymentMethod])

    if (!isOpen) return null

    const fillTestCard = () => {
        setCardNumber('4111 1111 1111 1111')
        setCardExpiry('12/28')
        setCardCvv('123')
        setCardName('Test User')
        setErrorMsg('')
    }

    const fillTestUpi = () => {
        setUpiId('success@razorpay')
        setErrorMsg('')
    }

    const handleSimulateSuccess = async (e) => {
        e.preventDefault()
        setErrorMsg('')

        if (activeTab === 'CARD') {
            if (!cardNumber.trim() || !cardExpiry.trim() || !cardCvv.trim()) {
                setErrorMsg('Please enter card details or click "Fill Test Card".')
                return
            }
        } else if (upiMode === 'UPI' && !upiId.trim()) {
            setErrorMsg('Please enter a UPI ID or click "Fill Test UPI".')
            return
        }

        setStatus('processing')
        try {
            const createRes = await fetch('/api/payments/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount }),
            })
            const createData = await createRes.json()

            // If real Razorpay Test Keys are configured and SDK loads, open official Razorpay Checkout
            if (createData?.mode === 'razorpay_sdk' && createData?.keyId && typeof window !== 'undefined') {
                const loadScript = () =>
                    new Promise((resolve) => {
                        if (window.Razorpay) return resolve(true)
                        const script = document.createElement('script')
                        script.src = 'https://checkout.razorpay.com/v1/checkout.js'
                        script.onload = () => resolve(true)
                        script.onerror = () => resolve(false)
                        document.body.appendChild(script)
                    })

                const loaded = await loadScript()
                if (loaded && window.Razorpay) {
                    const rzp = new window.Razorpay({
                        key: createData.keyId,
                        amount: createData.order.amount,
                        currency: createData.order.currency,
                        name: 'GoCart',
                        description: 'Order Payment',
                        order_id: createData.order.id,
                        handler: async (response) => {
                            const verifyRes = await fetch('/api/payments/verify', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ ...response, mode: 'razorpay_sdk' }),
                            })
                            const verifyData = await verifyRes.json()
                            if (verifyData?.verified) {
                                setPaymentId(verifyData.paymentId)
                                setStatus('success')
                                onPaymentSuccess({
                                    paymentId: verifyData.paymentId,
                                    method: activeTab === 'CARD' ? 'CARD' : upiMode,
                                })
                            } else {
                                setStatus('failed')
                                setErrorMsg('Signature verification failed.')
                            }
                        },
                        modal: {
                            ondismiss: () => setStatus('idle'),
                        },
                    })
                    rzp.open()
                    return
                }
            }

            // Built-in Razorpay Sandbox Simulator
            const generatedId = `pay_test_${Math.random().toString(36).substring(2, 12)}`
            const verifyRes = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    razorpay_order_id: createData?.order?.id,
                    razorpay_payment_id: generatedId,
                    mode: 'sandbox_fallback',
                }),
            })
            const verifyData = await verifyRes.json()
            const finalPaymentId = verifyData?.paymentId || generatedId
            setPaymentId(finalPaymentId)
            setStatus('success')
            setTimeout(() => {
                onPaymentSuccess({
                    paymentId: finalPaymentId,
                    method: activeTab === 'CARD' ? 'CARD' : upiMode,
                })
            }, 800)
        } catch {
            setStatus('failed')
            setErrorMsg('Payment processing failed. Please try again.')
        }
    }

    const handleSimulateFailure = () => {
        setStatus('processing')
        setErrorMsg('')
        setTimeout(() => {
            setStatus('failed')
            setErrorMsg('Test payment declined by Razorpay Sandbox. You can retry or switch method.')
        }, 700)
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
                {/* Razorpay Checkout Top Bar */}
                <div className="bg-[#072654] text-white px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="size-9 rounded-lg bg-[#3395FF] flex items-center justify-center font-bold text-base">
                            R
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="font-semibold text-sm">GoCart</p>
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-900">
                                    Test Mode
                                </span>
                            </div>
                            <p className="text-xs text-blue-200">
                                Razorpay Trusted Business
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="text-right">
                            <p className="text-[10px] uppercase text-blue-200">Amount</p>
                            <p className="font-bold text-base">
                                {currency}{Number(amount).toLocaleString()}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={status === 'processing'}
                            className="text-blue-200 hover:text-white p-1 rounded transition disabled:opacity-50"
                            aria-label="Close Razorpay modal"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Method Tabs */}
                <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => { setActiveTab('CARD'); setErrorMsg(''); setStatus('idle') }}
                        className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${activeTab === 'CARD' ? 'border-[#3395FF] text-[#072654] bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                    >
                        <CreditCard size={15} /> Card (Debit / Credit)
                    </button>
                    <button
                        type="button"
                        onClick={() => { setActiveTab('UPI_NETBANKING'); setErrorMsg(''); setStatus('idle') }}
                        className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${activeTab === 'UPI_NETBANKING' ? 'border-[#3395FF] text-[#072654] bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                    >
                        <Smartphone size={15} /> UPI / NetBanking
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {status === 'success' ? (
                        <div className="py-6 text-center space-y-3">
                            <CheckCircle2 size={48} className="mx-auto text-emerald-500" />
                            <h3 className="text-lg font-semibold text-slate-900">Payment Successful (Test)</h3>
                            <p className="text-xs text-slate-500">
                                Payment ID: <span className="font-mono font-medium text-slate-700">{paymentId}</span>
                            </p>
                            <p className="text-xs text-slate-400">Redirecting to your orders...</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSimulateSuccess} className="space-y-4 text-sm">
                            {errorMsg && (
                                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            {activeTab === 'CARD' ? (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-medium text-slate-600">Card Details</label>
                                        <button
                                            type="button"
                                            onClick={fillTestCard}
                                            className="text-xs font-semibold text-[#3395FF] hover:underline"
                                        >
                                            Fill Test Card
                                        </button>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Card Number (e.g. 4111 1111 1111 1111)"
                                        value={cardNumber}
                                        onChange={(e) => setCardNumber(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#3395FF]"
                                    />
                                    <div className="grid grid-cols-2 gap-3">
                                        <input
                                            type="text"
                                            placeholder="MM/YY"
                                            value={cardExpiry}
                                            onChange={(e) => setCardExpiry(e.target.value)}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#3395FF]"
                                        />
                                        <input
                                            type="password"
                                            placeholder="CVV"
                                            maxLength={4}
                                            value={cardCvv}
                                            onChange={(e) => setCardCvv(e.target.value)}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#3395FF]"
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Cardholder Name"
                                        value={cardName}
                                        onChange={(e) => setCardName(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#3395FF]"
                                    />
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { setUpiMode('UPI'); setErrorMsg('') }}
                                            className={`flex-1 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${upiMode === 'UPI' ? 'border-[#3395FF] bg-blue-50 text-[#072654]' : 'border-slate-200 text-slate-600'}`}
                                        >
                                            <Smartphone size={14} /> UPI ID
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setUpiMode('NETBANKING'); setErrorMsg('') }}
                                            className={`flex-1 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${upiMode === 'NETBANKING' ? 'border-[#3395FF] bg-blue-50 text-[#072654]' : 'border-slate-200 text-slate-600'}`}
                                        >
                                            <Landmark size={14} /> NetBanking
                                        </button>
                                    </div>

                                    {upiMode === 'UPI' ? (
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-medium text-slate-600">Enter UPI ID</label>
                                                <button
                                                    type="button"
                                                    onClick={fillTestUpi}
                                                    className="text-xs font-semibold text-[#3395FF] hover:underline"
                                                >
                                                    Fill Test UPI
                                                </button>
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="e.g. success@razorpay"
                                                value={upiId}
                                                onChange={(e) => setUpiId(e.target.value)}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#3395FF]"
                                            />
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <label className="text-xs font-medium text-slate-600">Select Bank</label>
                                            <select
                                                value={selectedBank}
                                                onChange={(e) => setSelectedBank(e.target.value)}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#3395FF]"
                                            >
                                                {BANKS.map((bank) => (
                                                    <option key={bank} value={bank}>{bank}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="pt-2 space-y-2">
                                <button
                                    type="submit"
                                    disabled={status === 'processing'}
                                    className="w-full py-2.5 rounded-lg bg-[#3395FF] hover:bg-[#1e84f5] text-white font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
                                >
                                    {status === 'processing' ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" /> Processing Test Payment...
                                        </>
                                    ) : (
                                        <>
                                            <Lock size={15} /> Pay {currency}{Number(amount).toLocaleString()} (Simulate Success)
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    disabled={status === 'processing'}
                                    onClick={handleSimulateFailure}
                                    className="w-full py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium transition disabled:opacity-60"
                                >
                                    Simulate Payment Failure
                                </button>
                            </div>
                        </form>
                    )}

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                        <Lock size={12} /> Secured by Razorpay Sandbox (Test Environment)
                    </div>
                </div>
            </div>
        </div>
    )
}

export default RazorpayTestModal
