'use client'
import { Download, Printer, X } from 'lucide-react'
import React from 'react'

const InvoiceModal = ({ order, onClose }) => {
    if (!order) return null

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'

    const handleDownloadHtml = () => {
        const rows = (order.orderItems || [])
            .map(
                (item) => `
                <tr>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${item.product?.name || 'Product'}</td>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">${currency}${item.price}</td>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">${currency}${(item.price * item.quantity).toFixed(2)}</td>
                </tr>`
            )
            .join('')

        const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Invoice - ${order.id}</title></head>
<body style="font-family:Arial,sans-serif;max-width:720px;margin:40px auto;color:#1e293b;">
    <h1 style="margin:0;color:#072654;">GoCart Invoice</h1>
    <p style="color:#64748b;margin-top:4px;">Order ID: <strong>${order.id}</strong> &bull; Date: ${new Date(order.createdAt).toLocaleString()}</p>
    <hr style="border:none;border-top:1px solid #cbd5e1;margin:20px 0;" />
    <p><strong>Billed To:</strong> ${order.address?.name || 'Customer'}</p>
    <p>${order.address?.street || ''}, ${order.address?.city || ''}, ${order.address?.state || ''} ${order.address?.zip || ''}, ${order.address?.country || ''}</p>
    <p>Phone: ${order.address?.phone || 'N/A'}</p>
    <p><strong>Payment Method:</strong> ${order.paymentMethod} (${order.isPaid ? 'PAID' : 'PENDING'})</p>
    <table style="width:100%;border-collapse:collapse;margin-top:20px;">
        <thead>
            <tr style="background:#f8fafc;">
                <th style="padding:8px;text-align:left;border-bottom:2px solid #cbd5e1;">Item</th>
                <th style="padding:8px;text-align:center;border-bottom:2px solid #cbd5e1;">Qty</th>
                <th style="padding:8px;text-align:right;border-bottom:2px solid #cbd5e1;">Price</th>
                <th style="padding:8px;text-align:right;border-bottom:2px solid #cbd5e1;">Total</th>
            </tr>
        </thead>
        <tbody>${rows}</tbody>
    </table>
    <h2 style="text-align:right;margin-top:20px;">Total: ${currency}${order.total}</h2>
</body>
</html>`

        const blob = new Blob([html], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `gocart-invoice-${order.id}.html`
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 bg-[#072654] text-white flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-semibold">GoCart Order Invoice</h2>
                        <p className="text-xs text-blue-200">Order #{order.id}</p>
                    </div>
                    <button type="button" onClick={onClose} className="text-blue-200 hover:text-white p-1">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 space-y-4 text-sm text-slate-700">
                    <div className="flex justify-between flex-wrap gap-2 text-xs text-slate-500">
                        <span>Date: <strong className="text-slate-700">{new Date(order.createdAt).toLocaleString()}</strong></span>
                        <span>Payment: <strong className="text-slate-700">{order.paymentMethod}</strong> ({order.isPaid ? 'Paid' : 'Pending'})</span>
                    </div>

                    {order.address && (
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-0.5">
                            <p className="font-semibold text-slate-700">{order.address.name}</p>
                            <p className="text-slate-500">
                                {order.address.street}, {order.address.city}, {order.address.state} {order.address.zip}, {order.address.country}
                            </p>
                            <p className="text-slate-500">Phone: {order.address.phone}</p>
                        </div>
                    )}

                    <table className="w-full text-xs border-collapse">
                        <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                                <th className="py-2 text-left">Product</th>
                                <th className="py-2 text-center">Qty</th>
                                <th className="py-2 text-right">Price</th>
                                <th className="py-2 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {(order.orderItems || []).map((item, idx) => (
                                <tr key={idx}>
                                    <td className="py-2 font-medium text-slate-800">{item.product?.name || 'Product'}</td>
                                    <td className="py-2 text-center">{item.quantity}</td>
                                    <td className="py-2 text-right">{currency}{item.price}</td>
                                    <td className="py-2 text-right font-medium">{currency}{(item.price * item.quantity).toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="pt-3 border-t border-slate-200 flex justify-between items-center font-semibold text-base text-slate-900">
                        <span>Total Amount</span>
                        <span>{currency}{order.total}</span>
                    </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-white transition"
                    >
                        <Printer size={14} /> Print / PDF
                    </button>
                    <button
                        type="button"
                        onClick={handleDownloadHtml}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#072654] text-white text-xs font-medium hover:bg-[#0b3575] transition"
                    >
                        <Download size={14} /> Download Invoice
                    </button>
                </div>
            </div>
        </div>
    )
}

export default InvoiceModal
