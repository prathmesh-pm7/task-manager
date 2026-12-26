import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { apiRequest } from './api'
import { emptyWorkspace, workspaceReducer, optimisticWorkspace } from './workspaceState'

export function useWorkspace() {
    const [state, dispatch] = useReducer(workspaceReducer, emptyWorkspace)
    const [refresh, setRefresh] = useState(0)
    const locks = useRef(new Map())

    useEffect(() => {
        let active = true
        Promise.all([apiRequest('/tasks'), apiRequest('/projects')])
            .then(([tasks, projects]) => {
                if (active) dispatch({ type: 'loaded', tasks: tasks.tasks || [], projects: projects.projects || [] })
            })
            .catch(error => { if (active) dispatch({ type: 'load-failed', error: error.message }) })
        return () => { active = false }
    }, [refresh])

    const view = useMemo(() => optimisticWorkspace(state), [state])
    const pendingIds = state.pending.map(op => op.id)
    const projectBusy = state.pending.some(op => op.entity === 'project')

    async function mutate(entity, action, id, payload, notice) {
        const key = id || 'local-' + crypto.randomUUID()
        // Project deletion can cascade into tasks, so project operations are
        // exclusive. Independent task operations can complete in either order.
        const busy = locks.current
        if (!state.loaded || state.loading || busy.has(key) ||
            (entity === 'project' && busy.size > 0) ||
            [...busy.values()].some(op => op.entity === 'project')) return false
        const op = { id: key, entity, action, payload, createdAt: new Date().toISOString() }
        busy.set(key, op)
        dispatch({ type: 'start', op })
        try {
            const result = await apiRequest('/' + entity + 's' + (action === 'create' ? '' : '/' + encodeURIComponent(id)), {
                method: action === 'create' ? 'POST' : action === 'edit' ? 'PUT' : 'DELETE',
                ...(action !== 'delete' && { body: JSON.stringify(payload) })
            })
            if (action !== 'delete' && !result[entity]?.id) throw new Error('The server did not confirm the change.')
            dispatch({ type: 'success', op, result, notice })
            return true
        } catch (error) {
            dispatch({ type: 'failure', op, error: (error.message || 'Unable to save.') + ' Change rolled back. Refresh before retrying if the connection was interrupted.' })
            return false
        } finally {
            busy.delete(key)
        }
    }

    return {
        ...view, pendingIds, projectBusy, mutate,
        reload() { if (!locks.current.size && !state.loading) { dispatch({ type: 'load' }); setRefresh(key => key + 1) } },
        dismiss() { dispatch({ type: 'dismiss' }) }
    }
}
