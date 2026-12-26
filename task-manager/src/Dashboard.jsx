import { useEffect, useMemo, useRef, useState } from 'react'
import { apiRequest } from './services/api'
import KanbanBoard from './components/tasks/KanbanBoard'
import TaskForm from './components/tasks/TaskForm'
import ConfirmDialog from './components/common/ConfirmDialog'
import './Dashboard.css'

const statusLabels = { TODO: 'To do', IN_PROGRESS: 'In progress', DONE: 'Completed' }

function TaskModal({ onClose, children }) {
    const ref = useRef(null)
    useEffect(() => {
        const dialog = ref.current
        dialog.showModal()
        return () => { if (dialog.open) dialog.close() }
    }, [])
    return (
        <dialog ref={ref} className="task-modal" aria-labelledby="task-modal-title"
            onCancel={(event) => { event.preventDefault(); onClose() }}>
            <button type="button" className="modal-close" aria-label="Close task form" onClick={onClose}>×</button>
            {children}
        </dialog>
    )
}

function Dashboard({ showStats = true, initialProjectId = '', onOpenTasks }) {
    const [tasks, setTasks] = useState([])
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [loaded, setLoaded] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [refreshKey, setRefreshKey] = useState(0)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingTask, setEditingTask] = useState(null)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [priorityFilter, setPriorityFilter] = useState('ALL')
    const [projectFilter, setProjectFilter] = useState(initialProjectId || 'ALL')
    const [quickTitle, setQuickTitle] = useState('')
    const [quickSaving, setQuickSaving] = useState(false)
    const [deleteTask, setDeleteTask] = useState(null)
    const [deleting, setDeleting] = useState(false)
    const pendingRef = useRef(new Set())
    const [pendingIds, setPendingIds] = useState([])

    useEffect(() => {
        let active = true
        async function fetchWorkspace() {
            try {
                setLoading(true)
                setError('')
                const [taskData, projectData] = await Promise.all([apiRequest('/tasks'), apiRequest('/projects')])
                if (active) {
                    setTasks(taskData.tasks || [])
                    setProjects(projectData.projects || [])
                    setLoaded(true)
                }
            } catch (err) {
                if (active) setError(err.message || 'Unable to load your workspace.')
            } finally {
                if (active) setLoading(false)
            }
        }
        fetchWorkspace()
        return () => { active = false }
    }, [refreshKey])

    const inboxId = projects.find(project => project.isInbox)?.id
    const normalProjects = projects.filter(project => !project.isInbox)
    const selectedProject = normalProjects.find(project => project.id === projectFilter)
    const projectLabel = projectFilter === 'INBOX' ? 'Inbox' : selectedProject?.name

    const filteredTasks = useMemo(() => {
        const query = search.trim().toLowerCase()
        return tasks.filter(task => {
            const matchesSearch = !query || task.title.toLowerCase().includes(query)
                || (task.description || '').toLowerCase().includes(query)
                || (task.project?.name || '').toLowerCase().includes(query)
            const matchesStatus = statusFilter === 'ALL' || task.status === statusFilter
            const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter
            const matchesProject = projectFilter === 'ALL' || task.projectId === (projectFilter === 'INBOX' ? inboxId : projectFilter)
            return matchesSearch && matchesStatus && matchesPriority && matchesProject
        })
    }, [tasks, search, statusFilter, priorityFilter, projectFilter, inboxId])

    const stats = useMemo(() => ({
        total: tasks.length,
        inProgress: tasks.filter(task => task.status === 'IN_PROGRESS').length,
        completed: tasks.filter(task => task.status === 'DONE').length,
        highPriority: tasks.filter(task => task.priority === 'HIGH' && task.status !== 'DONE').length
    }), [tasks])

    function clearFilters() {
        setSearch(''); setStatusFilter('ALL'); setPriorityFilter('ALL'); setProjectFilter('ALL')
    }

    function closeForm() { setIsFormOpen(false); setEditingTask(null) }

    function onTaskSaved(task) {
        closeForm()
        if (task) setTasks(current => current.some(item => item.id === task.id)
            ? current.map(item => item.id === task.id ? task : item) : [task, ...current])
        setNotice('Task saved.')
        setRefreshKey(key => key + 1)
    }

    async function quickCapture(event) {
        event.preventDefault()
        if (!quickTitle.trim() || quickSaving) return
        try {
            setQuickSaving(true); setError(''); setNotice('')
            const data = await apiRequest('/tasks', {
                method: 'POST', body: JSON.stringify({ title: quickTitle.trim(), projectId: null })
            })
            if (data.task) setTasks(current => [data.task, ...current])
            setQuickTitle(''); setNotice('Task added to Inbox.')
            setRefreshKey(key => key + 1)
        } catch (err) { setError(err.message || 'Unable to add task.') }
        finally { setQuickSaving(false) }
    }

    async function handleStatusChange(taskId, status) {
        if (pendingRef.current.has(taskId)) return
        pendingRef.current.add(taskId); setPendingIds([...pendingRef.current])
        try {
            setError(''); setNotice('')
            const data = await apiRequest(`/tasks/${taskId}`, {
                method: 'PUT', body: JSON.stringify({ status })
            })
            setTasks(current => current.map(task => task.id === taskId ? data.task : task))
            setNotice('Task moved to ' + statusLabels[status] + '.')
        } catch (err) { setError(err.message || 'Unable to update task status.') }
        finally { pendingRef.current.delete(taskId); setPendingIds([...pendingRef.current]) }
    }

    async function confirmDelete() {
        if (!deleteTask || deleting) return
        const task = deleteTask
        try {
            setDeleting(true); setError(''); setNotice('')
            await apiRequest(`/tasks/${task.id}`, { method: 'DELETE' })
            setTasks(current => current.filter(item => item.id !== task.id))
            setNotice('Task deleted.')
        } catch (err) { setError(err.message || 'Unable to delete task.') }
        finally { setDeleting(false); setDeleteTask(null) }
    }

    const title = showStats ? 'Workspace overview' : (projectLabel || 'My Tasks')

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>{title}</h1>
                    <p>{showStats ? 'Your task summary and a quick place to capture work.' : (projectLabel ? 'Tasks in this project.' : 'Organize and manage all your tasks.')}</p>
                </div>
                <button type="button" className="create-task-button" onClick={() => { setEditingTask(null); setIsFormOpen(true) }}>+ Create task</button>
            </div>

            {error && <p className="dashboard-error" role="alert">{error} <button type="button" className="retry-button" onClick={() => setRefreshKey(key => key + 1)}>Retry loading</button></p>}
            {notice && <p className="dashboard-notice" role="status">{notice}</p>}
            {loading && !loaded ? <p className="dashboard-message" role="status">Loading your workspace...</p> : !loaded ? (
                <p className="dashboard-message">Workspace data is unavailable. You can try again.</p>
            ) : showStats ? (
                <>
                    <section className="dashboard-stats" aria-label="Task summary">
                        <article className="stat-card"><span>Total tasks</span><strong>{stats.total}</strong></article>
                        <article className="stat-card"><span>In progress</span><strong>{stats.inProgress}</strong></article>
                        <article className="stat-card"><span>Completed</span><strong>{stats.completed}</strong></article>
                        <article className="stat-card"><span>High priority open</span><strong>{stats.highPriority}</strong></article>
                    </section>
                    <form className="quick-capture" onSubmit={quickCapture}>
                        <label htmlFor="quick-task-title">Quick capture</label>
                        <div>
                            <input id="quick-task-title" placeholder="What do you need to do?" value={quickTitle}
                                maxLength={120} onChange={event => setQuickTitle(event.target.value)} />
                            <button type="submit" disabled={quickSaving || !quickTitle.trim()}>{quickSaving ? 'Adding…' : 'Add to Inbox'}</button>
                        </div>
                        <p>No project required. You can organize this task later.</p>
                    </form>
                    <section className="recent-work" aria-label="Recent tasks">
                        <div className="recent-heading"><h2>Recent tasks</h2><button type="button" onClick={onOpenTasks}>Open task board</button></div>
                        {tasks.length === 0 ? <div className="dashboard-empty"><h2>Your task board is clear.</h2><p>Add your first task to Inbox.</p></div> : (
                            <ul className="recent-list">
                                {tasks.slice(0, 6).map(task => (
                                    <li key={task.id}><div><h3>{task.title}</h3><p>{task.project?.name || 'Inbox'}</p></div>
                                        <span>{statusLabels[task.status] || task.status}</span>
                                        <button type="button" onClick={() => { setEditingTask(task); setIsFormOpen(true) }}>Edit</button></li>
                                ))}
                            </ul>
                        )}
                    </section>
                </>
            ) : (
                <>
                    <section className="task-toolbar" aria-label="Search and filter tasks">
                        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
                            placeholder="Search tasks, descriptions or projects..." aria-label="Search tasks" />
                        <select aria-label="Filter by project" value={projectFilter} onChange={event => setProjectFilter(event.target.value)}>
                            <option value="ALL">All projects</option><option value="INBOX">Inbox</option>
                            {normalProjects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
                            {projectFilter !== 'ALL' && projectFilter !== 'INBOX' && !selectedProject && <option value={projectFilter}>Project unavailable</option>}
                        </select>
                        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter by status">
                            <option value="ALL">All statuses</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Completed</option>
                        </select>
                        <select value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)} aria-label="Filter by priority">
                            <option value="ALL">All priorities</option><option value="HIGH">High priority</option><option value="MEDIUM">Medium priority</option><option value="LOW">Low priority</option>
                        </select>
                    </section>
                    {tasks.length === 0 ? (
                        <div className="dashboard-empty"><h2>Your task board is clear.</h2><p>Create your first task. A project is optional.</p>
                            <button type="button" onClick={() => setIsFormOpen(true)}>Create your first task</button></div>
                    ) : filteredTasks.length === 0 ? (
                        <div className="dashboard-empty"><h2>No matching tasks</h2><p>Try changing your search or filters.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>
                    ) : (
                        <KanbanBoard tasks={filteredTasks} pendingIds={pendingIds} onEdit={task => { setEditingTask(task); setIsFormOpen(true) }}
                            onDelete={setDeleteTask} onStatusChange={handleStatusChange} />
                    )}
                </>
            )}

            {isFormOpen && <TaskModal onClose={closeForm}>
                <TaskForm key={editingTask?.id || 'new-task'} projects={projects} projectsLoading={loading}
                    initialTask={editingTask} defaultProjectId={selectedProject?.id || ''} onTaskCreated={onTaskSaved} />
            </TaskModal>}

            {deleteTask && <ConfirmDialog title="Delete task?" description={`Delete "${deleteTask.title}"? This cannot be undone.`}
                busy={deleting} onCancel={() => setDeleteTask(null)} onConfirm={confirmDelete} />}
        </div>
    )
}

export default Dashboard
