import { useState } from 'react'
import './TaskForm.css'

function TaskForm({ projects, projectsLoading = false, initialTask = null, draft = null, disabled = false, defaultDueDate = '', defaultProjectId = '', onTaskCreated }) {
    const [title, setTitle] = useState(draft?.title ?? initialTask?.title ?? '')
    const [description, setDescription] = useState(draft?.description ?? initialTask?.description ?? '')
    const selectedProjectId = draft ? (draft.projectId || '') : initialTask?.projectId ?? defaultProjectId
    const [projectId, setProjectId] = useState(projects.some(project => project.id === selectedProjectId && !project.isInbox) ? selectedProjectId : '')
    const [priority, setPriority] = useState(draft?.priority ?? initialTask?.priority ?? 'MEDIUM')
    const [dueDate, setDueDate] = useState(
        draft ? (draft.dueDate || '') : initialTask?.dueDate ? new Date(initialTask.dueDate).toISOString().slice(0, 10) : initialTask ? '' : defaultDueDate
    )
    const isEditing = Boolean(initialTask)

    const handleSubmit = (event) => {
        event.preventDefault()
        if (disabled || !title.trim()) return
        onTaskCreated({
            title: title.trim(), description, priority, dueDate: dueDate || null,
            projectId: projectId || null, ...(!isEditing && { status: 'TODO' })
        })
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

            <button type="submit" disabled={disabled || !title.trim()}>
                {isEditing ? 'Save changes' : 'Create task'}
            </button>
        </form>
    )
}

export default TaskForm
