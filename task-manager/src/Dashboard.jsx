import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from './services/api'
import KanbanBoard from './components/tasks/KanbanBoard'
import TaskForm from './components/tasks/TaskForm'
import './Dashboard.css'

function Dashboard({ showStats = true }) {
    const [tasks, setTasks] = useState([])
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refreshKey, setRefreshKey] = useState(0)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingTask, setEditingTask] = useState(null)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [priorityFilter, setPriorityFilter] = useState('ALL')

    useEffect(() => {
        let active = true

        async function fetchDashboardData() {
            try {
                setLoading(true)
                setError('')

                const [taskData, projectData] = await Promise.all([
                    apiRequest('/tasks'),
                    apiRequest('/projects')
                ])

                if (active) {
                    setTasks(taskData.tasks || [])
                    setProjects(projectData.projects || [])
                }
            } catch (err) {
                if (active) setError(err.message || 'Unable to load your tasks.')
            } finally {
                if (active) setLoading(false)
            }
        }

        fetchDashboardData()
        return () => { active = false }
    }, [refreshKey])

    useEffect(() => {
        if (!isFormOpen) return undefined

        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setIsFormOpen(false)
                setEditingTask(null)
            }
        }

        document.body.style.overflow = 'hidden'
        window.addEventListener('keydown', handleEscape)

        return () => {
            document.body.style.overflow = ''
            window.removeEventListener('keydown', handleEscape)
        }
    }, [isFormOpen])

    const filteredTasks = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase()

        return tasks.filter((task) => {
            const matchesSearch = !normalizedSearch
                || task.title.toLowerCase().includes(normalizedSearch)
                || (task.description || '').toLowerCase().includes(normalizedSearch)
                || (task.project?.name || '').toLowerCase().includes(normalizedSearch)

            const matchesStatus = statusFilter === 'ALL' || task.status === statusFilter
            const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter

            return matchesSearch && matchesStatus && matchesPriority
        })
    }, [tasks, search, statusFilter, priorityFilter])

    const stats = useMemo(() => ({
        total: tasks.length,
        inProgress: tasks.filter((task) => task.status === 'IN_PROGRESS').length,
        completed: tasks.filter((task) => task.status === 'DONE').length,
        highPriority: tasks.filter((task) => task.priority === 'HIGH' && task.status !== 'DONE').length
    }), [tasks])

    function closeForm() {
        setIsFormOpen(false)
        setEditingTask(null)
    }

    function refreshTasks() {
        closeForm()
        setRefreshKey((key) => key + 1)
    }

    async function handleStatusChange(taskId, status) {
        try {
            setError('')
            await apiRequest(`/tasks/${taskId}`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            })
            setRefreshKey((key) => key + 1)
        } catch (err) {
            setError(err.message || 'Unable to update task status.')
        }
    }

    async function handleDelete(task) {
        const confirmed = window.confirm(`Delete "${task.title}"? This cannot be undone.`)
        if (!confirmed) return

        try {
            setError('')
            await apiRequest(`/tasks/${task.id}`, { method: 'DELETE' })
            setTasks((current) => current.filter((item) => item.id !== task.id))
        } catch (err) {
            setError(err.message || 'Unable to delete this task.')
        }
    }

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <p className="dashboard-eyebrow">WORKSPACE OVERVIEW</p>
                    <h1>{showStats ? 'Workspace overview' : 'My Tasks'}</h1>
                    <p>Organize your work and keep your momentum.</p>
                </div>
                <button className="create-task-button" onClick={() => setIsFormOpen(true)}>
                    + Create task
                </button>
            </div>

            {showStats && <section className="dashboard-stats" aria-label="Task summary">
                <article className="stat-card"><span>Total tasks</span><strong>{stats.total}</strong></article>
                <article className="stat-card"><span>In progress</span><strong>{stats.inProgress}</strong></article>
                <article className="stat-card"><span>Completed</span><strong>{stats.completed}</strong></article>
                <article className="stat-card"><span>High priority open</span><strong>{stats.highPriority}</strong></article>
            </section>}

            <section className="task-toolbar" aria-label="Search and filter tasks">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search tasks, descriptions or projects..."
                    aria-label="Search tasks"
                />
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
                    <option value="ALL">All statuses</option>
                    <option value="TODO">To do</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="DONE">Completed</option>
                </select>
                <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filter by priority">
                    <option value="ALL">All priorities</option>
                    <option value="HIGH">High priority</option>
                    <option value="MEDIUM">Medium priority</option>
                    <option value="LOW">Low priority</option>
                </select>
            </section>

            {error && <p className="dashboard-error" role="alert">{error}</p>}
            {loading ? (
                <p className="dashboard-message">Loading your workspace...</p>
            ) : tasks.length === 0 ? (
                <div className="dashboard-empty">
                    <h2>Your task board is clear.</h2>
                    <p>{projects.length === 0 ? 'Create a project first, then add your first task.' : 'Create your first task to get your board moving.'}</p>
                </div>
            ) : filteredTasks.length === 0 ? (
                <div className="dashboard-empty">
                    <h2>No matching tasks</h2>
                    <p>Try changing your search or filters.</p>
                    <button type="button" onClick={() => { setSearch(''); setStatusFilter('ALL'); setPriorityFilter('ALL') }}>Clear filters</button>
                </div>
            ) : (
                <KanbanBoard
                    tasks={filteredTasks}
                    onEdit={(task) => { setEditingTask(task); setIsFormOpen(true) }}
                    onDelete={handleDelete}
                    onStatusChange={handleStatusChange}
                />
            )}

            {isFormOpen && (
                <div className="modal-overlay" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeForm()
                }}>
                    <div
                        className="task-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="task-modal-title"
                    >
                        <button type="button" className="modal-close" aria-label="Close task form" onClick={closeForm}>×</button>
                        <TaskForm
                            key={editingTask?.id || 'new-task'}
                            projects={projects}
                            initialTask={editingTask}
                            onTaskCreated={refreshTasks}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

export default Dashboard
