import crypto from 'crypto'

const SESSION_SECRET = process.env.AUTH_SECRET || 'gocart_dev_secret_change_in_prod'
export const SESSION_COOKIE_NAME = 'gocart_session'

export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex')
    const derived = crypto.scryptSync(password, salt, 64).toString('hex')
    return `${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false
    const [salt, keyHex] = storedHash.split(':')
    const derived = crypto.scryptSync(password, salt, 64)
    const keyBuf = Buffer.from(keyHex, 'hex')
    if (derived.length !== keyBuf.length) return false
    return crypto.timingSafeEqual(derived, keyBuf)
}

export function signSession(payload) {
    const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url')
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
    return `${data}.${sig}`
}

export function verifySession(token) {
    if (!token || !token.includes('.')) return null
    const [data, sig] = token.split('.')
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
    const sigBuf = Buffer.from(sig)
    const expBuf = Buffer.from(expected)
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null
    }
    try {
        return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
    } catch {
        return null
    }
}
