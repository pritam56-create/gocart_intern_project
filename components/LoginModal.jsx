'use client'
import { Lock, Mail, User, X } from 'lucide-react'
import React, { useState } from 'react'
import toast from 'react-hot-toast'

const LoginModal = ({ isOpen, onClose, onLoginSuccess }) => {
    const [mode, setMode] = useState('login') // 'login' | 'signup'
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    if (!isOpen) return null

    const syncUserToBackend = async (userPayload) => {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userPayload),
        })
        const data = await res.json()
        if (!res.ok) {
            throw new Error(data?.error || 'Authentication failed')
        }
        return data?.user || userPayload
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!email.trim() || !password.trim() || (mode === 'signup' && !name.trim())) {
            toast.error('Please fill in all required fields.')
            return
        }

        try {
            const user = await syncUserToBackend({
                id: `user_${Date.now()}`,
                name: mode === 'signup' ? name.trim() : email.split('@')[0],
                email: email.trim(),
                password,
                mode,
            })

            try {
                localStorage.setItem('gocart_user', JSON.stringify(user))
            } catch {
                // ignore storage errors
            }

            toast.success(mode === 'signup' ? `Welcome to GoCart, ${user.name}!` : `Signed in as ${user.name}`)
            onLoginSuccess(user)
            onClose()
        } catch (err) {
            toast.error(err.message)
        }
    }

    const handleDemoLogin = async () => {
        try {
            const demoUser = await syncUserToBackend({
                id: 'user_demo_1',
                name: 'GreatStack Demo',
                email: 'demo@gocart.com',
                mode: 'login',
            })
            try {
                localStorage.setItem('gocart_user', JSON.stringify(demoUser))
            } catch {
                // ignore
            }
            toast.success('Signed in as Demo User!')
            onLoginSuccess(demoUser)
            onClose()
        } catch (err) {
            toast.error(err.message)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            {mode === 'login' ? 'Sign in to GoCart' : 'Create a GoCart Account'}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {mode === 'login' ? 'Access your orders, cart, and saved addresses' : 'Join GoCart to start shopping'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
                        aria-label="Close login modal"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
                    {mode === 'signup' && (
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                            <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2">
                                <User size={16} className="text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="John Doe"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full outline-none"
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Email Address</label>
                        <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2">
                            <Mail size={16} className="text-slate-400" />
                            <input
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full outline-none"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
                        <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2">
                            <Lock size={16} className="text-slate-400" />
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full outline-none"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white font-semibold transition"
                    >
                        {mode === 'login' ? 'Login' : 'Create Account'}
                    </button>

                    <button
                        type="button"
                        onClick={handleDemoLogin}
                        className="w-full py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium transition"
                    >
                        Quick Demo Login
                    </button>

                    <p className="text-center text-xs text-slate-500 pt-1">
                        {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                        <button
                            type="button"
                            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                            className="text-indigo-600 font-semibold hover:underline"
                        >
                            {mode === 'login' ? 'Sign Up' : 'Login'}
                        </button>
                    </p>
                </form>
            </div>
        </div>
    )
}

export default LoginModal
