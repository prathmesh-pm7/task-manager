import express from 'express'
import prisma from '../lib/prisma.js'
import { requireAuth } from '../middleware/auth.js'
import { resolveTaskProject } from '../lib/inbox.js'

const router = express.Router()

// The form sends a calendar date; reject coercion and rollover (e.g. February 30).
function parseDueDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
    const date = new Date(value + 'T00:00:00.000Z')
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null
}
// POST /api/tasks
router.post('/', requireAuth, async (req, res) => {
    try {
        const {
            title,
            description,
            status,
            priority,
            dueDate,
            projectId
        } = req.body

        // 1. Validate title
        if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
            return res.status(400).json({
                success: false,
                message: 'Task title must contain between 1 and 120 characters.'
            })
        }

        // 2. Validate project ID
        if (projectId !== undefined && projectId !== null && projectId !== '' && (typeof projectId !== 'string' || !projectId.trim())) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is invalid.'
            })
        }

        // 3. Validate status
        const validStatuses = ['TODO', 'IN_PROGRESS', 'DONE']

        if (status !== undefined && !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid task status.'
            })
        }

        // 4. Validate priority
        const validPriorities = ['LOW', 'MEDIUM', 'HIGH']

        if (priority !== undefined && !validPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid task priority.'
            })
        }

        // 6. Validate due date
        let parsedDueDate = null

        if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
            parsedDueDate = parseDueDate(dueDate)

            if (!parsedDueDate) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid due date.'
                })
            }
        }

        if (description !== undefined && description !== null && (typeof description !== 'string' || description.length > 2000)) {
            return res.status(400).json({ success: false, message: 'Task description cannot exceed 2000 characters.' })
        }

        // Resolve an optional project only after validating the task. A blank project uses Inbox.
        const project = await resolveTaskProject(projectId, req.user.id)
        if (!project) return res.status(404).json({ success: false, message: 'Project not found.' })

        // 7. Create task
        const task = await prisma.task.create({
            data: {
                title: title.trim(),
                description:
                    typeof description === 'string' && description.trim()
                        ? description.trim()
                        : null,
                status: status ?? 'TODO',
                priority: priority ?? 'MEDIUM',
                dueDate: parsedDueDate,
                projectId: project.id
            },
            include: { project: { select: { id: true, name: true } } }
        })

        return res.status(201).json({
            success: true,
            message: 'Task created successfully!',
            task
        })

    } catch (error) {
        console.error('Task creation error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while creating the task.'
        })
    }
})
// GET /api/tasks
router.get('/', requireAuth, async (req, res) => {
    try {
        const tasks = await prisma.task.findMany({
            where: {
                project: {
                    userId: req.user.id
                }
            },
            include: {
                project: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return res.status(200).json({
            success: true,
            count: tasks.length,
            tasks
        })

    } catch (error) {
        console.error('Fetch tasks error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while fetching tasks.'
        })
    }
})
// GET /api/tasks/:id
router.get('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params

        const task = await prisma.task.findFirst({
            where: {
                id,
                project: {
                    userId: req.user.id
                }
            },
            include: {
                project: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        })

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found.'
            })
        }

        return res.status(200).json({
            success: true,
            task
        })

    } catch (error) {
        console.error('Fetch task error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while fetching the task.'
        })
    }
})
// PUT /api/tasks/:id
router.put('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params
        const { title, description, status, priority, dueDate, projectId } = req.body

        // 1. Check whether the task belongs to the logged-in user
        const existingTask = await prisma.task.findFirst({
            where: {
                id,
                project: {
                    userId: req.user.id
                }
            }
        })

        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: 'Task not found.'
            })
        }

        // 2. Prepare only the fields provided by the user
        const data = {}

        if (title !== undefined) {
            if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
                return res.status(400).json({
                    success: false,
                    message: 'Task title must contain between 1 and 120 characters.'
                })
            }

            data.title = title.trim()
        }

        if (description !== undefined) {
            if (description !== null && typeof description !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Description must be text or null.'
                })
            }

            if (typeof description === 'string' && description.length > 2000) {
                return res.status(400).json({
                    success: false,
                    message: 'Task description cannot exceed 2000 characters.'
                })
            }

            data.description = description?.trim() || null
        }

        if (status !== undefined) {
            const validStatuses = ['TODO', 'IN_PROGRESS', 'DONE']

            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task status.'
                })
            }

            data.status = status
        }

        if (priority !== undefined) {
            const validPriorities = ['LOW', 'MEDIUM', 'HIGH']

            if (!validPriorities.includes(priority)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task priority.'
                })
            }

            data.priority = priority
        }

        if (dueDate !== undefined) {
            if (dueDate === null || dueDate === '') {
                data.dueDate = null
            } else {
                const parsedDueDate = parseDueDate(dueDate)

                if (!parsedDueDate) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid due date.'
                    })
                }

                data.dueDate = parsedDueDate
            }
        }
        if (projectId !== undefined) {
            if (projectId !== null && projectId !== '' && (typeof projectId !== 'string' || !projectId.trim())) {
                return res.status(400).json({ success: false, message: 'Project ID is invalid.' })
            }
            const project = await resolveTaskProject(projectId, req.user.id)
            if (!project) return res.status(404).json({ success: false, message: 'Project not found.' })
            data.projectId = project.id
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one field must be provided to update.'
            })
        }

        // 3. Update task
        const updatedTask = await prisma.task.update({
            where: { id },
            data,
            include: {
                project: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        })

        return res.status(200).json({
            success: true,
            message: 'Task updated successfully!',
            task: updatedTask
        })

    } catch (error) {
        console.error('Task update error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while updating the task.'
        })
    }
})
// DELETE /api/tasks/:id
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params

        // 1. Verify task ownership
        const existingTask = await prisma.task.findFirst({
            where: {
                id,
                project: {
                    userId: req.user.id
                }
            }
        })

        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: 'Task not found.'
            })
        }

        // 2. Delete task
        await prisma.task.delete({
            where: { id }
        })

        return res.status(200).json({
            success: true,
            message: 'Task deleted successfully!'
        })

    } catch (error) {
        console.error('Task deletion error:', error.code || error.name)

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while deleting the task.'
        })
    }
})
export default router