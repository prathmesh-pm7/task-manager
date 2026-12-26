// Confirmed server data is separate from optimistic operations. Removing one
// failed operation never rolls back an unrelated successful or pending change.
export const emptyWorkspace = { tasks: [], projects: [], pending: [], error: '', notice: '', loading: true, loaded: false }

function replace(items, id, value) {
    if (!value) return items.filter(item => item.id !== id)
    return items.some(item => item.id === id)
        ? items.map(item => item.id === id ? value : item)
        : [value, ...items]
}

function apply(state, op, result) {
    let { tasks, projects } = state
    const { entity, action, id, payload } = op
    if (entity === 'task') {
        if (action === 'delete') tasks = replace(tasks, id, null)
        else {
            const previous = tasks.find(item => item.id === id)
            const project = 'projectId' in payload
                ? (payload.projectId ? projects.find(p => p.id === payload.projectId) : projects.find(p => p.isInbox))
                : previous?.project
            const task = result?.task || {
                status: 'TODO', priority: 'MEDIUM', description: null, dueDate: null,
                createdAt: op.createdAt, ...previous, ...payload, id,
                projectId: project?.id || ('projectId' in payload ? (payload.projectId || 'local-inbox') : previous?.projectId),
                project: project || { id: 'local-inbox', name: 'Inbox' }
            }
            if (!projects.some(p => p.id === task.projectId) && (payload.projectId === null || task.projectId === 'local-inbox')) {
                projects = [{ id: task.projectId, name: 'Inbox', isInbox: true, createdAt: op.createdAt }, ...projects]
            }
            tasks = replace(tasks, id, task)
        }
    } else if (action === 'delete') {
        projects = replace(projects, id, null)
        tasks = tasks.filter(task => task.projectId !== id)
    } else {
        const previous = projects.find(item => item.id === id)
        projects = replace(projects, id, result?.project || {
            isInbox: false, createdAt: op.createdAt, ...previous, ...payload, id
        })
    }
    return { ...state, tasks, projects }
}

export function workspaceReducer(state, event) {
    switch (event.type) {
        case 'load': return { ...state, loading: true, error: '', notice: '' }
        case 'loaded': return { ...state, loading: false, loaded: true, tasks: event.tasks, projects: event.projects }
        case 'load-failed': return { ...state, loading: false, error: event.error }
        case 'start': return { ...state, pending: [...state.pending, event.op], error: '', notice: '' }
        case 'success': {
            const next = apply(state, event.op, event.result)
            return { ...next, pending: state.pending.filter(op => op !== event.op), notice: event.notice }
        }
        case 'failure': return {
            ...state, pending: state.pending.filter(op => op !== event.op),
            error: event.error, notice: ''
        }
        case 'dismiss': return { ...state, error: '', notice: '' }
        default: return state
    }
}

export function optimisticWorkspace(state) {
    const view = state.pending.reduce((current, op) => apply(current, op), state)
    const projectById = new Map(view.projects.map(project => [project.id, project]))
    const tasks = view.tasks.map(task => ({
        ...task, project: projectById.get(task.projectId) || task.project
    }))
    const taskCounts = new Map()
    for (const task of tasks) taskCounts.set(task.projectId, (taskCounts.get(task.projectId) || 0) + 1)
    const projects = view.projects.map(project => ({
        ...project, _count: { tasks: taskCounts.get(project.id) || 0 }
    }))
    return { ...view, tasks, projects }
}
