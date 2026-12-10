
import { useState } from 'react'
import { apiRequest } from '../../services/api'
import './TaskForm.css'

function TaskForm({ projects, onTaskCreated }) {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [projectId, setProjectId] = useState('')
    const [priority, setPriority] = useState('MEDIUM')
    const [dueDate, setDueDate] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            setLoading(true)
            setError(null)

            await apiRequest('/tasks', {
                method: 'POST',
                body: JSON.stringify({
                    title,
                    description,
                    projectId,
                    priority,
                    status: 'TODO',
                    ...(dueDate && { dueDate })
                })
            })

            setTitle('')
            setDescription('')
            setProjectId('')
            setPriority('MEDIUM')
            setDueDate('')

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
                <h2 id="task-modal-title">Create a Task</h2>
                <p>Add a new task to your workspace.</p>
            </div>

            <div className="form-group">
                <label htmlFor="task-title">Task title</label>
                <input
                    id="task-title"
                    type="text"
                    placeholder="e.g. Complete project documentation"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="task-description">Description</label>
                <textarea
                    id="task-description"
                    placeholder="Add details about this task..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                />
            </div>

            <div className="form-group">
                <label htmlFor="task-project">Project</label>
                <select
                    id="task-project"
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    required
                >
                    <option value="">Select a project</option>
                    {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                            {project.name}
                        </option>
                    ))}
                </select>
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label htmlFor="task-priority">Priority</label>
                    <select
                        id="task-priority"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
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
                        onChange={(e) => setDueDate(e.target.value)}
                    />
                </div>
            </div>

            {error && <p className="error-message">{error}</p>}

            <button
                type="submit"
                disabled={loading || projects.length === 0}
            >
                {loading ? 'Creating task...' : 'Create Task'}
            </button>

            {projects.length === 0 && (
                <p className="form-hint">
                    Create a project before adding a task.
                </p>
            )}
        </form>
    )
}

export default TaskForm