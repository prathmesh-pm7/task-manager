import { useState } from 'react'
import { apiRequest } from '../../services/api'
import './TaskForm.css'

function TaskForm({ projects, projectsLoading = false, initialTask = null, defaultProjectId = '', onTaskCreated }) {
    const [title, setTitle] = useState(initialTask?.title ?? '')
    const [description, setDescription] = useState(initialTask?.description ?? '')
    const selectedProjectId = initialTask?.projectId ?? defaultProjectId
    const [projectId, setProjectId] = useState(projects.some(project => project.id === selectedProjectId && project.isInbox) ? '' : selectedProjectId)
    const [priority, setPriority] = useState(initialTask?.priority ?? 'MEDIUM')
    const [dueDate, setDueDate] = useState(
        initialTask?.dueDate ? new Date(initialTask.dueDate).toISOString().slice(0, 10) : ''
    )
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const isEditing = Boolean(initialTask)

    const handleSubmit = async (event) => {
        event.preventDefault()

        try {
            setLoading(true)
            setError(null)

            const payload = {
                title: title.trim(),
                description,
                priority,
                dueDate: dueDate || null,
                projectId: projectId || null,
                ...(!isEditing && { status: 'TODO' })
            }

            const result = await apiRequest(
                isEditing ? `/tasks/${initialTask.id}` : '/tasks',
                {
                    method: isEditing ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            )

            onTaskCreated(result.task)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="task-form">
            <div className="task-form-heading">
                <h2 id="task-modal-title">{isEditing ? 'Edit task' : 'Create a task'}</h2>
                <p>{isEditing ? 'Update the details of this task.' : 'Add a new task to your workspace.'}</p>
            </div>

            <div className="form-group">
                <label htmlFor="task-title">Task title</label>
                <input
                    id="task-title"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Complete project documentation"
                    autoFocus
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="task-description">Description</label>
                <textarea
                    id="task-description"
                    maxLength={2000}
                    placeholder="Add details about this task..."
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                />
            </div>

            <div className="form-group">
                <label htmlFor="task-project">Project (optional)</label>
                <select id="task-project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                    <option value="">Inbox (no project)</option>
                    {projects.filter(project => !project.isInbox).map(project => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                    {initialTask?.project && projectId && !projects.some(project => project.id === projectId) && (
                        <option value={projectId}>{initialTask.project.name}</option>
                    )}
                </select>
                {projectsLoading ? <p className="form-hint" role="status">Loading projects… You can still capture a task in Inbox.</p>
                    : <p className="form-hint">Leave this as Inbox to organize the task later.</p>}
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label htmlFor="task-priority">Priority</label>
                    <select
                        id="task-priority"
                        value={priority}
                        onChange={(event) => setPriority(event.target.value)}
                    >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="task-due-date">Due date</label>
                    <input
                        id="task-due-date"
                        type="date"
                        value={dueDate}
                        onChange={(event) => setDueDate(event.target.value)}
                    />
                </div>
            </div>

            {error && <p className="error-message" role="alert">{error}</p>}

            <button type="submit" disabled={loading || !title.trim()}>
                {loading ? 'Saving...' : isEditing ? 'Save changes' : 'Create task'}
            </button>
        </form>
    )
}

export default TaskForm
