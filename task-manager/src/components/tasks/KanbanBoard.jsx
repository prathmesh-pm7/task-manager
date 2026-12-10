
import TaskCard from './TaskCard'
import './KanbanBoard.css'

function KanbanBoard({ tasks }) {
    const columns = [
        {
            id: 'TODO',
            title: 'To Do',
            description: 'Waiting to get started'
        },
        {
            id: 'IN_PROGRESS',
            title: 'In Progress',
            description: 'Currently working on'
        },
        {
            id: 'DONE',
            title: 'Completed',
            description: 'Successfully finished'
        }
    ]

    return (
        <section className="kanban-board">
            {columns.map((column) => {
                const columnTasks = tasks.filter(
                    (task) => task.status === column.id
                )

                return (
                    <div className="kanban-column" key={column.id}>
                        <div className="kanban-column-header">
                            <div>
                                <h2>{column.title}</h2>
                                <p>{column.description}</p>
                            </div>

                            <span className="kanban-count">
                                {columnTasks.length}
                            </span>
                        </div>

                        <div className="kanban-column-tasks">
                            {columnTasks.length > 0 ? (
                                columnTasks.map((task) => (
                                    <TaskCard
                                        key={task.id}
                                        task={task}
                                    />
                                ))
                            ) : (
                                <p className="kanban-empty">
                                    No tasks here yet.
                                </p>
                            )}
                        </div>
                    </div>
                )
            })}
        </section>
    )
}

export default KanbanBoard
