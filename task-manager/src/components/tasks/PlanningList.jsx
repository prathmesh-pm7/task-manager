import { dueDay, formatDay, planningGroups } from '../../services/planning'
import './PlanningList.css'

function PlanningList({ tasks, today, view, pendingIds, blocked, onEdit, onDelete, onStatusChange, onCreate }) {
    const groups = planningGroups(tasks, today, view)
    const count = groups.reduce((sum, group) => sum + group.tasks.length, 0)
    if (!count) return (
        <div className="dashboard-empty planning-empty">
            <h2>{view === 'today' ? 'You’re all caught up.' : 'Nothing scheduled yet.'}</h2>
            <p>{view === 'today' ? 'No overdue or due-today tasks. Add something or take a break.' : 'Tasks with future due dates will appear here.'}</p>
            <button type="button" disabled={blocked} onClick={onCreate}>{view === 'today' ? 'Plan a task for today' : 'Schedule a task'}</button>
        </div>
    )
    return (
        <section className="planning-list" aria-label={view === 'today' ? 'Today’s plan' : 'Upcoming plan'}>
            {groups.filter(group => group.tasks.length || view === 'today' && group.key === 'today').map(group => (
                <section className={'planning-group' + (group.key === 'overdue' ? ' planning-overdue' : '')} key={group.key} aria-label={group.label}>
                    <header className="planning-group-heading">
                        <h2>{group.label}</h2>
                        <span>{group.tasks.length} {group.tasks.length === 1 ? 'task' : 'tasks'}</span>
                    </header>
                    {group.tasks.length === 0 ? <p className="planning-group-empty">No other tasks due today.</p> :
                        <ul>{group.tasks.map(task => {
                            const pending = pendingIds.includes(task.id)
                            const disabled = pending || blocked
                            return (
                                <li className="planning-task" key={task.id} aria-busy={pending}>
                                    <button className="planning-complete" type="button" disabled={disabled}
                                        aria-label={'Complete ' + task.title} title="Mark complete"
                                        onClick={() => onStatusChange(task.id, 'DONE')}><span aria-hidden="true">✓</span></button>
                                    <div className="planning-task-main">
                                        <h3>{task.title}</h3>
                                        <p>{task.project?.name || 'Inbox'} <span aria-hidden="true">·</span> {formatDay(dueDay(task), { month: 'short', day: 'numeric' })}</p>
                                        {task.description && <p className="planning-description">{task.description}</p>}
                                    </div>
                                    <span className={'task-priority ' + (task.priority || 'MEDIUM').toLowerCase()}>{task.priority || 'MEDIUM'}</span>
                                    <select aria-label={'Change status for ' + task.title} value={task.status} disabled={disabled}
                                        onChange={event => onStatusChange(task.id, event.target.value)}>
                                        <option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Completed</option>
                                    </select>
                                    <details className="task-menu">
                                        <summary aria-label={'Actions for ' + task.title}>⋯</summary>
                                        <div className="task-menu-items">
                                            <button disabled={disabled} type="button" onClick={event => { event.currentTarget.closest('details').open = false; onEdit(task) }}>Edit</button>
                                            <button disabled={disabled} type="button" className="task-delete-button" onClick={event => { event.currentTarget.closest('details').open = false; onDelete(task) }}>Delete</button>
                                        </div>
                                    </details>
                                </li>
                            )
                        })}</ul>}
                </section>
            ))}
        </section>
    )
}

export default PlanningList
