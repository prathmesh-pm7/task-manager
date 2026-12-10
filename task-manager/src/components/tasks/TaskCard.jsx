
import './TaskCard.css'

function TaskCard({ task }) {
    const priorityClass = task.priority.toLowerCase()

    const statusLabels = {
        TODO: 'To Do',
        IN_PROGRESS: 'In Progress',
        DONE: 'Completed'
    }

    const formattedDate = task.dueDate
        ? new Date(task.dueDate).toLocaleDateString()
        : 'No due date'

    return (
        <article className="task-card">
            <div className="task-card-top">
                <span className={`task-priority ${priorityClass}`}>
                    {task.priority}
                </span>

                <span className="task-status">
                    {statusLabels[task.status] || task.status}
                </span>
            </div>

            <h3>{task.title}</h3>

            <p className="task-description">
                {task.description || 'No description provided.'}
            </p>

            <div className="task-card-footer">
                <span>{task.project?.name || 'No project'}</span>
                <span>{formattedDate}</span>
            </div>
        </article>
    )
}

export default TaskCard
