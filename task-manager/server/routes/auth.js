
import express from 'express'
import bcrypt from 'bcrypt'
import crypto from 'node:crypto'
import { requireAuth } from '../middleware/auth.js'
import { authRateLimit } from '../middleware/rateLimit.js'
import { createSession } from '../lib/session.js'
import prisma from '../lib/prisma.js'

const router = express.Router()

router.post('/register', authRateLimit('register'), async (req, res) => {
    try {
        const { name, email, password } = req.body

        // 1. Validate required fields
        if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email and password are required.'
            })
        }

        // 2. Normalize input
        const normalizedName = name.trim()
        const normalizedEmail = email.trim().toLowerCase()

        if (!normalizedName || normalizedName.length > 80 || normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid name and email.'
            })
        }

        if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters and no more than 72 UTF-8 bytes.'
            })
        }

        // 3. Check for existing user
        const existingUser = await prisma.user.findUnique({
            where: {
                email: normalizedEmail
            }
        })

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.'
            })
        }

        // 4. Hash password
        const passwordHash = await bcrypt.hash(password, 12)

        // 5. Create user
        const user = await prisma.user.create({
            data: {
                name: normalizedName,
                email: normalizedEmail,
                passwordHash
            },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true
            }
        })

        // 6. Send safe response
        return res.status(201).json({
            success: true,
            message: 'Account created successfully!',
            user
        })

    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ success: false, message: 'An account with this email already exists.' })
        }
        console.error('Registration error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong during registration.'
        })
    }
})

// POST /api/auth/login
router.post('/login', authRateLimit('login'), async (req, res) => {
    try {
        const { email, password } = req.body

        // 1. Validate input
        if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required.'
            })
        }

        if (Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                success: false,
                message: 'Password must not exceed 72 UTF-8 bytes.'
            })
        }

        // 2. Normalize email
        const normalizedEmail = email.trim().toLowerCase()
        if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ success: false, message: 'Please provide a valid email.' })
        }

        // 3. Find user
        const user = await prisma.user.findUnique({
            where: {
                email: normalizedEmail
            }
        })

        // 4. Verify password
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            })
        }

        // 5. Create session
        const session = await createSession(user.id)

        // 6. Set HTTP-only cookie
        res.cookie('session', session.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            expires: session.expiresAt,
            path: '/'
        })

        // 7. Return safe user data
        return res.status(200).json({
            success: true,
            message: 'Login successful!',
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        })

    } catch (error) {
        console.error('Login error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong during login.'
        })
    }
})
// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user
    })
})
// POST /api/auth/logout
router.post('/logout', async (req, res) => {
    try {
        // A client may remain open after its session has expired or been revoked.
        // Logout is idempotent: revoke only a presented valid-shaped token, then
        // clear the cookie even when the session is already absent.
        const token = req.cookies?.session
        if (typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)) {
            const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
            await prisma.session.deleteMany({ where: { tokenHash } })
        }

        res.clearCookie('session', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        })

        return res.status(200).json({
            success: true,
            message: 'Logout successful!'
        })
    } catch (error) {
        console.error('Logout error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong during logout.'
        })
    }
})

export default router
