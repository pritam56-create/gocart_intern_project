import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, SESSION_COOKIE_NAME, signSession, verifyPassword } from '@/lib/auth'

export async function POST(request) {
    try {
        const body = await request.json()
        const { id, name, email, password, mode = 'login', role = 'USER', image = '' } = body

        if (!email) {
            return NextResponse.json({ ok: false, error: 'Email is required' }, { status: 400 })
        }

        let userPayload = null

        try {
            const existing = await prisma.user.findFirst({ where: { email } })

            if (mode === 'signup') {
                if (existing) {
                    return NextResponse.json({ ok: false, error: 'Account already exists with this email' }, { status: 409 })
                }
                const created = await prisma.user.create({
                    data: {
                        id: id || `user_${Date.now()}`,
                        name: name || email.split('@')[0],
                        email,
                        passwordHash: password ? hashPassword(password) : null,
                        role,
                        image,
                        cart: {},
                    },
                })
                userPayload = { id: created.id, name: created.name, email: created.email, role: created.role, image: created.image }
            } else if (existing) {
                if (existing.passwordHash && password && !verifyPassword(password, existing.passwordHash)) {
                    return NextResponse.json({ ok: false, error: 'Invalid email or password' }, { status: 401 })
                }
                const updated = await prisma.user.update({
                    where: { id: existing.id },
                    data: {
                        name: name || existing.name,
                        image: image || existing.image,
                    },
                })
                userPayload = { id: updated.id, name: updated.name, email: updated.email, role: updated.role, image: updated.image }
            } else {
                const created = await prisma.user.create({
                    data: {
                        id: id || `user_${Date.now()}`,
                        name: name || email.split('@')[0],
                        email,
                        passwordHash: password ? hashPassword(password) : null,
                        role,
                        image,
                        cart: {},
                    },
                })
                userPayload = { id: created.id, name: created.name, email: created.email, role: created.role, image: created.image }
            }
        } catch {
            // Graceful fallback when MySQL is not yet connected
            userPayload = {
                id: id || `user_${Date.now()}`,
                name: name || email.split('@')[0],
                email,
                role,
                image,
            }
        }

        const token = signSession(userPayload)
        const res = NextResponse.json({ ok: true, user: userPayload })
        res.cookies.set(SESSION_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
        })
        return res
    } catch (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
}
