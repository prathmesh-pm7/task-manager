
import crypto from 'node:crypto'
import prisma from './prisma.js'

const SESSION_DURATION_DAYS = 7

export async function createSession(userId) {
    // Generate a secure random token
    const token = crypto.randomBytes(32).toString('hex')

    // Create a deterministic SHA-256 hash
    const tokenHash = crypto
        .createHash('sha256')
        .update(token)
        .digest('hex')

    // Calculate session expiry
    const expiresAt = new Date(
        Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
    )

    // Remove expired sessions for this user while keeping other active devices.
    await prisma.session.deleteMany({ where: { userId, expiresAt: { lte: new Date() } } })

    // Save the hashed token in the database
    await prisma.session.create({
        data: {
            tokenHash,
            userId,
            expiresAt
        }
    })

    // Return original token for the browser cookie
    return {
        token,
        expiresAt
    }
}
