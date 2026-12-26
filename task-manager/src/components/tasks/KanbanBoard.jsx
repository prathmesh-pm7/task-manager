import { useRef, useState } from 'react'
import TaskCard from './TaskCard'
import './KanbanBoard.css'

const columns = [
    { id: 'TODO', title: 'To Do', description: 'Waiting to get started' },
    { id: 'IN_PROGRESS', title: 'In Progress', description: 'Currently working on' },
    { id: 'DONE', title: 'Completed', description: 'Successfully finished' }
]

function KanbanBoard({ tasks, onEdit, onDelete, onStatusChange, pendingIds }) {
    const activeTaskId = useRef('')
    const [dropStatus, setDropStatus] = useState('')

    function startDrag(event, task) {
        if (pendingIds.includes(task.id)) { event.preventDefault(); return }
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', task.id)
        activeTaskId.current = task.id
    }

    function stopDrag() {
        activeTaskId.current = ''
        setDropStatus('')
    }

    function drop(event, status) {
        event.preventDefault()
        const id = event.dataTransfer.getData('text/plain')
        const task = tasks.find(item => item.id === id)
        // Accept only a drag originating from the active board, never an external ID.
        if (id === activeTaskId.current && task && task.status !== status && !pendingIds.includes(id)) onStatusChange(id, status)
        stopDrag()
    }

    return (
        <>
            <p className="kanban-help">Drag a task to a different column, or use its Move to menu.</p>
            <section className="kanban-board" aria-label="Tasks by status">
                {columns.map((column) => {
                    const columnTasks = tasks.filter((task) => task.status === column.id)
                    return (
                        <div className={'kanban-column' + (dropStatus === column.id ? ' is-drop-target' : '')}
                            key={column.id} data-column-status={column.id}
                            onDragOver={(event) => { if (activeTaskId.current) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setDropStatus(column.id) } }}
                            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDropStatus('') }}
                            onDrop={(event) => drop(event, column.id)}>
                            <div className="kanban-column-header">
                                <div><h2>{column.title}</h2><p>{column.description}</p></div>
                                <span className="kanban-count">{columnTasks.length}</span>
                            </div>
                            <div className="kanban-column-tasks">
                                {columnTasks.length ? columnTasks.map((task) => (
                                    <TaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange}
                                        pending={pendingIds.includes(task.id)} onDragStart={startDrag} onDragEnd={stopDrag} />
                                )) : <p className="kanban-empty">No tasks here yet.</p>}
                            </div>
                        </div>
                    )
                })}
            </section>
        </>
    )
}

export default KanbanBoard
