import { useEffect, useMemo, useRef, useState } from 'react'
import KanbanBoard from './components/tasks/KanbanBoard'
import TaskForm from './components/tasks/TaskForm'
import ConfirmDialog from './components/common/ConfirmDialog'
import PlanningList from './components/tasks/PlanningList'
import { formatDay, localDay, nextDay, planningGroups } from './services/planning'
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

function Dashboard({ workspace, showStats = true, initialProjectId = '', dateView = '', fixedInbox = false, onOpenTasks, onNavigate }) {
    const { tasks, projects, loading, loaded, pendingIds, projectBusy, mutate } = workspace
    const blocked = !loaded || loading || projectBusy
    const [today, setToday] = useState(localDay)
    useEffect(() => {
        function updateDay() { setToday(localDay()) }
        const timer = window.setInterval(updateDay, 60000)
        window.addEventListener('focus', updateDay)
        return () => { window.clearInterval(timer); window.removeEventListener('focus', updateDay) }
    }, [])
    const [failedDraft, setFailedDraft] = useState(null)
    const [formDraft, setFormDraft] = useState(null)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingTask, setEditingTask] = useState(null)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [priorityFilter, setPriorityFilter] = useState('ALL')
    const [projectFilter, setProjectFilter] = useState(initialProjectId || 'ALL')
    const [quickTitle, setQuickTitle] = useState('')
    const [quickSaving, setQuickSaving] = useState(false)
    const [deleteTask, setDeleteTask] = useState(null)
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
        inProgress: tasks.filter(task => task.status === 'IN_PROGRESS').length,
        completed: tasks.filter(task => task.status === 'DONE').length
    }), [tasks])

    function clearFilters() {
        setSearch(''); setStatusFilter('ALL'); setPriorityFilter('ALL'); setProjectFilter(fixedInbox ? 'INBOX' : 'ALL')
    }

    function closeForm() { setIsFormOpen(false); setEditingTask(null); setFormDraft(null) }

    async function onTaskSaved(payload) {
        if (blocked || (editingTask && pendingIds.includes(editingTask.id))) return
        const task = editingTask
        closeForm()
        setFailedDraft(null)
        const saved = await mutate('task', task ? 'edit' : 'create', task?.id, payload, 'Task saved.')
        if (!saved) setFailedDraft({ task, payload })
    }

    async function quickCapture(event) {
        event.preventDefault()
        if (!quickTitle.trim() || quickSaving || blocked) return
        const title = quickTitle.trim()
        setQuickSaving(true)
        setQuickTitle('')
        const saved = await mutate('task', 'create', null, { title, projectId: null }, 'Task added to Inbox.')
        if (!saved) setQuickTitle(current => current || title)
        setQuickSaving(false)
    }

    function handleStatusChange(taskId, status) {
        if (blocked || pendingIds.includes(taskId)) return
        return mutate('task', 'edit', taskId, { status }, 'Task moved to ' + statusLabels[status] + '.')
    }

    function confirmDelete() {
        if (!deleteTask || blocked || pendingIds.includes(deleteTask.id)) return
        const task = deleteTask
        setDeleteTask(null)
        return mutate('task', 'delete', task.id, {}, 'Task deleted.')
    }

    function restoreDraft() {
        setEditingTask(failedDraft.task)
        setFormDraft(failedDraft.payload)
        setFailedDraft(null)
        setIsFormOpen(true)
    }

    const title = showStats ? 'Workspace overview' : dateView === 'today' ? 'Today' : dateView === 'upcoming' ? 'Upcoming' : (projectLabel || 'My Tasks')
    const description = showStats ? 'Your task summary and a quick place to capture work.'
        : dateView === 'today' ? formatDay(today) + ' · Your due and overdue tasks.'
        : dateView === 'upcoming' ? 'Plan ahead with your scheduled tasks.'
        : projectLabel ? 'Tasks in this project.' : 'Organize and manage all your tasks.'
    const todayCount = planningGroups(tasks, today, 'today').reduce((sum, group) => sum + group.tasks.length, 0)
    const upcomingCount = planningGroups(tasks, today, 'upcoming').reduce((sum, group) => sum + group.tasks.length, 0)
    const createTask = () => { setEditingTask(null); setFormDraft(null); setIsFormOpen(true) }

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>{title}</h1>
                    <p>{description}</p>
                </div>
                <button type="button" className="create-task-button" disabled={blocked} onClick={createTask}>+ Create task</button>
            </div>
            {failedDraft && <button className="restore-draft" type="button" disabled={blocked} onClick={restoreDraft}>Restore unsaved task draft</button>}
            {loading && !loaded ? <p className="dashboard-message" role="status">Loading your workspace...</p> : !loaded ? (
                <p className="dashboard-message">Workspace data is unavailable. You can try again.</p>
            ) : showStats ? (
                <>
                    <section className="dashboard-stats" aria-label="Task summary">
                        <button type="button" className="stat-card stat-link" aria-label="Open Today" onClick={() => onNavigate('today')}><span>Due & overdue</span><strong>{todayCount}</strong></button>
                        <button type="button" className="stat-card stat-link" aria-label="Open Upcoming" onClick={() => onNavigate('upcoming')}><span>Upcoming</span><strong>{upcomingCount}</strong></button>
                        <article className="stat-card"><span>In progress</span><strong>{stats.inProgress}</strong></article>
                        <article className="stat-card"><span>Completed</span><strong>{stats.completed}</strong></article>
                    </section>
                    <form className="quick-capture" onSubmit={quickCapture}>
                        <label htmlFor="quick-task-title">Quick capture</label>
                        <div>
                            <input id="quick-task-title" placeholder="What do you need to do?" value={quickTitle}
                                maxLength={120} onChange={event => setQuickTitle(event.target.value)} />
                            <button type="submit" disabled={blocked || quickSaving || !quickTitle.trim()}>{quickSaving ? 'Saving…' : 'Add to Inbox'}</button>
                        </div>
                        <p>No project required. You can organize this task later.</p>
                    </form>
                    <section className="recent-work" aria-label="Recent tasks">
                        <div className="recent-heading"><h2>Recent tasks</h2><button type="button" onClick={onOpenTasks}>Open task board</button></div>
                        {tasks.length === 0 ? <div className="dashboard-empty"><h2>Your task board is clear.</h2><p>Add your first task to Inbox.</p></div> : (
                            <ul className="recent-list">
                                {tasks.slice(0, 6).map(task => (
                                    <li key={task.id} aria-busy={pendingIds.includes(task.id)}><div className="recent-task">
                                        <button type="button" className={'recent-check' + (task.status === 'DONE' ? ' done' : '')}
                                            disabled={blocked || pendingIds.includes(task.id)}
                                            aria-label={(task.status === 'DONE' ? 'Reopen ' : 'Complete ') + task.title}
                                            title={task.status === 'DONE' ? 'Reopen task' : 'Mark task complete'}
                                            onClick={() => handleStatusChange(task.id, task.status === 'DONE' ? 'TODO' : 'DONE')}>
                                            <span aria-hidden="true">{task.status === 'DONE' ? '✓' : ''}</span>
                                        </button>
                                        <div><h3>{task.title}</h3><p>{task.project?.name || 'Inbox'}</p></div>
                                    </div>
                                        <span>{statusLabels[task.status] || task.status}</span>
                                        <button type="button" disabled={blocked || pendingIds.includes(task.id)} onClick={() => { setEditingTask(task); setIsFormOpen(true) }}>Edit</button></li>
                                ))}
                            </ul>
                        )}
                    </section>
                </>
            ) : dateView ? (
                <PlanningList tasks={tasks} today={today} view={dateView} pendingIds={pendingIds} blocked={blocked}
                    onEdit={task => { setEditingTask(task); setIsFormOpen(true) }} onDelete={setDeleteTask}
                    onStatusChange={handleStatusChange} onCreate={createTask} />
            ) : (
                <>
                    <section className="task-toolbar" aria-label="Search and filter tasks">
                        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
                            placeholder="Search tasks, descriptions or projects..." aria-label="Search tasks" />
                        <select aria-label="Filter by project" disabled={fixedInbox} value={projectFilter} onChange={event => setProjectFilter(event.target.value)}>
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
                    {tasks.length === 0 || (fixedInbox && !tasks.some(task => task.projectId === inboxId)) ? (
                        <div className="dashboard-empty"><h2>{fixedInbox ? 'Your Inbox is clear.' : 'Your task board is clear.'}</h2><p>{fixedInbox ? 'Capture a task here and organize it later.' : 'Create your first task. A project is optional.'}</p>
                            <button type="button" disabled={blocked} onClick={() => setIsFormOpen(true)}>Create your first task</button></div>
                    ) : filteredTasks.length === 0 ? (
                        <div className="dashboard-empty"><h2>No matching tasks</h2><p>Try changing your search or filters.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>
                    ) : (
                        <KanbanBoard tasks={filteredTasks} pendingIds={blocked ? tasks.map(task => task.id) : pendingIds} onEdit={task => { setEditingTask(task); setIsFormOpen(true) }}
                            onDelete={setDeleteTask} onStatusChange={handleStatusChange} />
                    )}
                </>
            )}

            {isFormOpen && <TaskModal onClose={closeForm}>
                <TaskForm key={editingTask?.id || 'new-task'} projects={projects} projectsLoading={loading}
                    initialTask={editingTask} draft={formDraft} disabled={blocked} defaultDueDate={dateView === 'today' ? today : dateView === 'upcoming' ? nextDay(today) : ''} defaultProjectId={selectedProject?.id || ''} onTaskCreated={onTaskSaved} />
            </TaskModal>}

            {deleteTask && <ConfirmDialog title="Delete task?" description={`Delete "${deleteTask.title}"? This cannot be undone.`}
                busy={blocked || pendingIds.includes(deleteTask.id)} onCancel={() => setDeleteTask(null)} onConfirm={confirmDelete} />}
        </div>
    )
}

export default Dashboard
