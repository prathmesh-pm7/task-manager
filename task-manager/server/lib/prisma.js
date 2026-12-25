import 'dotenv/config'
import { PrismaClient } from '../generated/prisma/client.ts'
import { PrismaLibSql } from '@prisma/adapter-libsql'

const url = process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL
const authToken = process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN

if (!url) {
    throw new Error('DATABASE_URL is required to connect to the database.')
}

if (process.env.VERCEL && (!/^libsql:\/\/|^https:\/\//.test(url) || !authToken)) {
    throw new Error('A remote libSQL URL and auth token are required on Vercel.')
}

const adapter = new PrismaLibSql({ url, authToken: authToken || undefined })

const prisma = new PrismaClient({ adapter })

export default prisma
