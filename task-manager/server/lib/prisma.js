import 'dotenv/config'
import { PrismaClient } from '../generated/prisma/client.ts'
import { PrismaLibSql } from '@prisma/adapter-libsql'

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to connect to the database.')
}

const adapter = new PrismaLibSql({
    url: process.env.DATABASE_URL,
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined
})

const prisma = new PrismaClient({ adapter })

export default prisma
