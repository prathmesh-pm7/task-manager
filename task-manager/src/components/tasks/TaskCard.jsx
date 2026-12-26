import './TaskCard.css'

const STATUS_OPTIONS = [
    { value: 'TODO', label: 'To Do' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'DONE', label: 'Completed' }
]

function TaskCard({ task, onEdit, onDelete, onStatusChange, pending, onDragStart, onDragEnd }) {
    const priorityClass = (task.priority || 'MEDIUM').toLowerCase()
    const formattedDate = task.dueDate
        ? new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(task.dueDate))
        : 'No due date'

    function runAction(event, action) {
        const menu = event.currentTarget.closest('details')
        if (menu) menu.open = false
        action(task)
    }

    return (
        <article className={'task-card' + (pending ? ' task-card-pending' : '')} data-task-id={task.id} aria-busy={pending}
            draggable={!pending} onDragStart={(event) => onDragStart(event, task)} onDragEnd={onDragEnd}>
            <div className="task-card-top">
                <span className={`task-priority ${priorityClass}`}>{task.priority}</span>
                <details className="task-menu">
                    <summary aria-label={'Actions for ' + task.title}>⋯</summary>
                    <div className="task-menu-items">
                        <button type="button" disabled={pending} onClick={(event) => runAction(event, onEdit)}>Edit</button>
                        <button type="button" disabled={pending} className="task-delete-button" onClick={(event) => runAction(event, onDelete)}>Delete</button>
                    </div>
                </details>
            </div>
            <h3>{task.title}</h3>
            {task.description && <p className="task-description">{task.description}</p>}
            <div className="task-card-footer">
                <span>{task.project?.name || 'Inbox'}</span><span>{formattedDate}</span>
            </div>
            <label className="task-status-control">
                <span>Move to</span>
                <select aria-label={`Change status for ${task.title}`} value={task.status} disabled={pending}
                    onChange={(event) => onStatusChange(task.id, event.target.value)}>
                    {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
            </label>
        </article>
    )
}

export default TaskCard
