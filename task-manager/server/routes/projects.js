import express from 'express'
import prisma from '../lib/prisma.js'
import { requireAuth } from '../middleware/auth.js'
import { isInboxProject, presentProject } from '../lib/inbox.js'

const router = express.Router()
// POST /api/projects
router.post('/', requireAuth, async (req, res) => {
    try {
        const { name, description } = req.body

        // 1. Validate project name
        if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Project name must contain between 1 and 100 characters.'
            })
        }

        if (description !== undefined && description !== null && (typeof description !== 'string' || description.length > 500)) {
            return res.status(400).json({ success: false, message: 'Project description cannot exceed 500 characters.' })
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
            project: presentProject(project)
        })

    } catch (error) {
        console.error('Project creation error:', error.code || error.name)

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
            projects: projects.map(presentProject)
        })

    } catch (error) {
        console.error('Fetch projects error:', error.code || error.name)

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
        console.error('Fetch project error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while fetching the project.'
        })
    }
})
// PUT /api/projects/:id
router.put('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params
        const { name, description } = req.body

        const existingProject = await prisma.project.findFirst({
            where: { id, userId: req.user.id }
        })

        if (!existingProject) {
            return res.status(404).json({
                success: false,
                message: 'Project not found.'
            })
        }

        if (isInboxProject(existingProject.id, req.user.id)) {
            return res.status(409).json({ success: false, message: 'Inbox is a built-in project and cannot be renamed.' })
        }

        const data = {}

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
                return res.status(400).json({
                    success: false,
                    message: 'Project name must contain between 1 and 100 characters.'
                })
            }
            data.name = name.trim()
        }

        if (description !== undefined) {
            if (description !== null && typeof description !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Project description must be text or null.'
                })
            }
            if (typeof description === 'string' && description.length > 500) {
                return res.status(400).json({
                    success: false,
                    message: 'Project description cannot exceed 500 characters.'
                })
            }
            data.description = description?.trim() || null
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Provide a project name or description to update.'
            })
        }

        const project = await prisma.project.update({
            where: { id },
            data,
            include: {
                _count: { select: { tasks: true } }
            }
        })

        return res.status(200).json({
            success: true,
            message: 'Project updated successfully.',
            project
        })
    } catch (error) {
        console.error('Project update error:', error.code || error.name)
        return res.status(500).json({
            success: false,
            message: 'Something went wrong while updating the project.'
        })
    }
})

// DELETE /api/projects/:id
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params
        const project = await prisma.project.findFirst({
            where: { id, userId: req.user.id },
            include: { _count: { select: { tasks: true } } }
        })

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found.'
            })
        }

        if (isInboxProject(project.id, req.user.id)) {
            return res.status(409).json({ success: false, message: 'Inbox is a built-in project and cannot be deleted.' })
        }

        await prisma.project.delete({ where: { id } })

        return res.status(200).json({
            success: true,
            message: 'Project and its tasks deleted successfully.',
            deletedTasks: project._count.tasks
        })
    } catch (error) {
        console.error('Project deletion error:', error.code || error.name)
        return res.status(500).json({
            success: false,
            message: 'Something went wrong while deleting the project.'
        })
    }
})

export default router