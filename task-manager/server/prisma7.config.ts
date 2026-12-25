import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
    schema: 'prisma/schema.prisma',
    migrations: {
        path: 'prisma/migrations'
    },
    // Prisma CLI schema changes are authored against local SQLite.
    // The application runtime connects to Turso through PrismaLibSql in lib/prisma.js.
    datasource: {
        url: process.env.LOCAL_DATABASE_URL || 'file:./dev.db'
    }
})
