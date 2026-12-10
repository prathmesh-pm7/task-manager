import express from 'express'
import prisma from '../lib/prisma.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()
// POST /api/projects
router.post('/', requireAuth, async (req, res) => {
    try {
        const { name, description } = req.body

        // 1. Validate project name
        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Project name is required.'
            })
        }

        // 2. Create project for the logged-in user
        const project = await prisma.project.create({
            data: {
                name: name.trim(),
                description:
                    typeof description === 'string' && description.trim()
                        ? description.trim()
                        : null,
                userId: req.user.id
            }
        })

        // 3. Send response
        return res.status(201).json({
            success: true,
            message: 'Project created successfully!',
            project
        })

    } catch (error) {
        console.error('Project creation error:', error)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while creating the project.'
        })
    }
})
// GET /api/projects
router.get('/', requireAuth, async (req, res) => {
    try {
        const projects = await prisma.project.findMany({
            where: {
                userId: req.user.id
            },
            include: {
                _count: {
                    select: {
                        tasks: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return res.status(200).json({
            success: true,
            count: projects.length,
            projects
        })

    } catch (error) {
        console.error('Fetch projects error:', error)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while fetching projects.'
        })
    }
})
// GET /api/projects/:id
router.get('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params

        const project = await prisma.project.findFirst({
            where: {
                id,
                userId: req.user.id
            },
            include: {
                tasks: true
            }
        })

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found.'
            })
        }

        return res.status(200).json({
            success: true,
            project
        })

    } catch (error) {
        console.error('Fetch project error:', error)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while fetching the project.'
        })
    }
})
export default router