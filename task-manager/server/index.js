import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import authRoutes from './routes/auth.js'
import projectRoutes from './routes/projects.js'
import taskRoutes from './routes/tasks.js'

const app = express()
const PORT = process.env.PORT || 5000

// Vercel terminates HTTPS before forwarding requests to the function.
// Trust one proxy hop so secure cookies and request protocol are handled correctly.
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1)
}

const allowedOrigins = new Set(
    [
        process.env.CLIENT_URL || 'http://localhost:5173',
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

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/tasks', taskRoutes)

// Health check
app.get('/api/health', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'Task Manager API is running!',
        status: 'healthy'
    })
})

// Central error handler. Do not expose internal error details to clients.
app.use((error, _req, res, _next) => {
    console.error('Unhandled API error:', error)

    if (res.headersSent) return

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
