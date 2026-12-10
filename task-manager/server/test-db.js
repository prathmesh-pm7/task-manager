import prisma from './lib/prisma.js'

async function testDatabase() {
    try {
        const result = await prisma.$queryRaw`SELECT 1 AS connected`

        console.log('Database connection successful!')
        console.log(result)
    } catch (error) {
        console.error('Database connection failed:', error)
    } finally {
        await prisma.$disconnect()
    }
}

testDatabase()
