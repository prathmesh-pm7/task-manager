import crypto from 'node:crypto'
import prisma from '../lib/prisma.js'

const WINDOW_MS = 15 * 60 * 1000

async function consume(scope, value, maximum) {
    const key = crypto.createHash('sha256').update(JSON.stringify([scope, value])).digest('hex')
    const now = BigInt(Date.now())
    const expiry = now + BigInt(WINDOW_MS)

    // One atomic statement: concurrent serverless requests cannot lose increments.
    const [row] = await prisma.$queryRaw`
        INSERT INTO "AuthRateLimit" ("key", "count", "expiresAt")
        VALUES (${key}, 1, ${expiry})
        ON CONFLICT ("key") DO UPDATE SET
            "count" = CASE WHEN "expiresAt" <= ${now} THEN 1 ELSE MIN("count" + 1, ${maximum + 1}) END,
            "expiresAt" = CASE WHEN "expiresAt" <= ${now} THEN ${expiry} ELSE "expiresAt" END
        RETURNING "count", "expiresAt"
    `
    return { allowed: Number(row.count) <= maximum, retryAfter: Math.max(1, Math.ceil((Number(row.expiresAt) - Number(now)) / 1000)) }
}

export function authRateLimit(kind) {
    return async (req, res, next) => {
        try {
            // Express trusts only the single deployment proxy in production.
            const ip = req.ip || req.socket.remoteAddress || 'unknown'
            const ipResult = await consume(kind + ':ip', ip, kind === 'login' ? 50 : 10)
            let result = ipResult

            if (result.allowed && kind === 'login' && typeof req.body?.email === 'string') {
                const email = req.body.email.trim().toLowerCase()
                if (email.length <= 254) {
                    result = await consume('login:account-ip', [email, ip], 8)
                    if (result.allowed) result = await consume('login:account', email, 30)
                }
            }

            // Opportunistic removal; the index makes expired-row cleanup inexpensive.
            if (crypto.randomInt(100) === 0) {
                await prisma.authRateLimit.deleteMany({ where: { expiresAt: { lte: BigInt(Date.now()) } } })
            }

            if (!result.allowed) {
                res.set('Retry-After', String(result.retryAfter))
                return res.status(429).json({ success: false, message: 'Too many attempts. Please try again later.' })
            }
            next()
        } catch (error) {
            // Fail closed if persistent throttling cannot be enforced.
            console.error('Authentication throttle unavailable:', error.code || error.name)
            return res.status(503).json({ success: false, message: 'Authentication temporarily unavailable.' })
        }
    }
}
