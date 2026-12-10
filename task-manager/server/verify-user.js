
import prisma from './lib/prisma.js'
import bcrypt from 'bcrypt'

async function verifyUser() {
    try {
        const user = await prisma.user.findUnique({
            where: {
                email: 'prathmesh.test@example.com'
            }
        })

        if (!user) {
            console.log('User not found.')
            return
        }

        const isHashed = user.passwordHash.startsWith('$2b$12$')
        const matchesOriginal = await bcrypt.compare(
            'TestPassword123',
            user.passwordHash
        )

        console.log('Password stored as bcrypt hash:', isHashed)
        console.log('Original password verifies:', matchesOriginal)
        console.log(
            'Plain-text password stored:',
            user.passwordHash === 'TestPassword123'
        )
    } catch (error) {
        console.error(error)
    } finally {
        await prisma.$disconnect()
    }
}

verifyUser()
