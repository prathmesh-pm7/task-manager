
import crypto from 'node:crypto'
import prisma from '../lib/prisma.js'

export async function requireAuth(req, res, next) {
    try {
        // 1. Read session token from cookie
        const token = req.cookies?.session

        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            })
        }

        // 2. Hash the token using SHA-256
        const tokenHash = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex')

        // 3. Find matching session
        const session = await prisma.session.findUnique({
            where: {
                tokenHash
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        })

        // 4. Reject missing or expired sessions
        if (!session || session.expiresAt <= new Date()) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired session.'
            })
        }

        // 5. Attach authenticated user to request
        req.user = session.user

        // 6. Continue to protected route
        next()

    } catch (error) {
        console.error('Authentication error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Authentication failed.'
        })
    }
}
