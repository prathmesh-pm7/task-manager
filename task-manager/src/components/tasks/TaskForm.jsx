import { useState } from 'react'
import { apiRequest } from '../../services/api'
import './TaskForm.css'

function TaskForm({ projects, initialTask = null, onTaskCreated }) {
    const [title, setTitle] = useState(initialTask?.title ?? '')
    const [description, setDescription] = useState(initialTask?.description ?? '')
    const [projectId, setProjectId] = useState(initialTask?.projectId ?? '')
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
                ...(!isEditing && { projectId, status: 'TODO' })
            }

            await apiRequest(
                isEditing ? `/tasks/${initialTask.id}` : '/tasks',
                {
                    method: isEditing ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            )

            onTaskCreated()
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

            {!isEditing && (
                <div className="form-group">
                    <label htmlFor="task-project">Project</label>
                    <select
                        id="task-project"
                        value={projectId}
                        onChange={(event) => setProjectId(event.target.value)}
                        required
                    >
                        <option value="">Select a project</option>
                        {projects.map((project) => (
                            <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                    </select>
                </div>
            )}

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

            <button type="submit" disabled={loading || (!isEditing && projects.length === 0)}>
                {loading ? 'Saving...' : isEditing ? 'Save changes' : 'Create task'}
            </button>

            {!isEditing && projects.length === 0 && (
                <p className="form-hint">Create a project before adding a task.</p>
            )}
        </form>
    )
}

export default TaskForm
