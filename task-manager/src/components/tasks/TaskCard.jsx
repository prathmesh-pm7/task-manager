import './TaskCard.css'

const STATUS_OPTIONS = [
    { value: 'TODO', label: 'To Do' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'DONE', label: 'Completed' }
]

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
    const priorityClass = (task.priority || 'MEDIUM').toLowerCase()
    const formattedDate = task.dueDate
        ? new Date(task.dueDate).toLocaleDateString(undefined, { timeZone: 'UTC' })
        : 'No due date'

    return (
        <article className="task-card">
            <div className="task-card-top">
                <span className={`task-priority ${priorityClass}`}>{task.priority}</span>
                <span className="task-status">{STATUS_OPTIONS.find((item) => item.value === task.status)?.label || task.status}</span>
            </div>

            <h3>{task.title}</h3>
            <p className="task-description">{task.description || 'No description provided.'}</p>

            <div className="task-card-footer">
                <span>{task.project?.name || 'No project'}</span>
                <span>{formattedDate}</span>
            </div>

            <div className="task-card-actions">
                <label className="task-status-control">
                    <span>Move to</span>
                    <select
                        aria-label={`Change status for ${task.title}`}
                        value={task.status}
                        onChange={(event) => onStatusChange(task.id, event.target.value)}
                    >
                        {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                </label>
                <div className="task-card-buttons">
                    <button type="button" onClick={() => onEdit(task)}>Edit</button>
                    <button type="button" className="task-delete-button" onClick={() => onDelete(task)}>Delete</button>
                </div>
            </div>
        </article>
    )
}

export default TaskCard
