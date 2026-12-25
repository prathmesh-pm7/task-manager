import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import authRoutes from './routes/auth.js'
import projectRoutes from './routes/projects.js'
import taskRoutes from './routes/tasks.js'
import prisma from './lib/prisma.js'

const app = express()
const PORT = process.env.PORT || 5000

// Vercel terminates HTTPS before forwarding requests to the function.
// Trust one proxy hop so secure cookies and request protocol are handled correctly.
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1)
}

const allowedOrigins = new Set(
    [
        process.env.CLIENT_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'),
        ...(process.env.ALLOWED_ORIGINS || '').split(',')
    ]
        .map((origin) => origin?.trim())
        .filter(Boolean)
)

// Middleware
app.use(cors({
    credentials: true,
    origin(origin, callback) {
        // Requests without an Origin header are typically same-origin,
        // server-to-server, or health checks. CORS is not applied to them.
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true)
        }

        return callback(new Error('Origin is not allowed by CORS'))
    }
}))

app.disable('x-powered-by')
app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
})
app.use(express.json({ limit: '1mb' }))
app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.path !== '/auth/logout' &&
        (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
        return res.status(400).json({ success: false, message: 'A JSON object is required.' })
    }
    next()
})
app.use(cookieParser())

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/tasks', taskRoutes)

// Health check
app.get('/api/health', async (_req, res) => {
    try {
        // Query the actual application tables, including the rate-limit migration.
        await prisma.$queryRaw`SELECT 1 FROM "User" WHERE 0 UNION ALL SELECT 1 FROM "Project" WHERE 0 UNION ALL SELECT 1 FROM "Task" WHERE 0 UNION ALL SELECT 1 FROM "Session" WHERE 0 UNION ALL SELECT 1 FROM "AuthRateLimit" WHERE 0`
        return res.json({ success: true, status: 'healthy' })
    } catch {
        return res.status(503).json({ success: false, status: 'unavailable', message: 'Database is not ready.' })
    }
})

app.use('/api', (_req, res) => res.status(404).json({ success: false, message: 'API route not found.' }))

// Central error handler. Do not expose internal error details to clients.
app.use((error, _req, res, _next) => {
    if (res.headersSent) return _next(error)

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'Invalid JSON.' })
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ success: false, message: 'Request body is too large.' })
    }
    console.error('Unhandled API error:', error.code || error.name)

    const isCorsError = error.message === 'Origin is not allowed by CORS'

    res.status(isCorsError ? 403 : 500).json({
        success: false,
        message: isCorsError
            ? 'This origin is not allowed.'
            : 'An unexpected server error occurred.'
    })
})

// Vercel supports Express applications that call app.listen().
// This also keeps the same entry point usable for local development.
app.listen(PORT, () => {
    console.log(`Task Manager API listening on port ${PORT}`)
})
