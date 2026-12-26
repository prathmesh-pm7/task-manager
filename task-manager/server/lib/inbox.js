import prisma from './prisma.js'

// A per-user Inbox is created only when needed. Its deterministic primary key
// avoids a schema migration and prevents duplicate system Inboxes.
export const inboxProjectId = userId => `inbox-${userId}`
export const isInboxProject = (id, userId) => id === inboxProjectId(userId)

export async function resolveTaskProject(projectId, userId) {
    if (projectId !== undefined && projectId !== null && projectId !== '') {
        return prisma.project.findFirst({ where: { id: projectId, userId } })
    }

    const id = inboxProjectId(userId)
    const existing = await prisma.project.findFirst({ where: { id, userId } })
    if (existing) return existing

    try {
        return await prisma.project.create({
            data: { id, name: 'Inbox', description: 'Tasks you have not assigned to a project.', userId }
        })
    } catch (error) {
        // Two requests can try to capture their first Inbox task at once.
        if (error.code !== 'P2002') throw error
        return prisma.project.findFirst({ where: { id, userId } })
    }
}

export function presentProject(project) {
    return { ...project, isInbox: isInboxProject(project.id, project.userId) }
}
