// Due dates are calendar dates (not instants). The API stores them at UTC
// midnight; comparing YYYY-MM-DD keys avoids shifting tasks across time zones.
export function localDay(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')].join('-')
}

export function nextDay(day) {
    const date = new Date(day + 'T00:00:00.000Z')
    date.setUTCDate(date.getUTCDate() + 1)
    return date.toISOString().slice(0, 10)
}

export function dueDay(task) {
    return typeof task.dueDate === 'string' ? task.dueDate.slice(0, 10) : ''
}

export function formatDay(day, options = { weekday: 'long', month: 'short', day: 'numeric' }) {
    return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(new Date(day + 'T00:00:00.000Z'))
}

const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 }

function sortTasks(tasks) {
    return tasks.slice().sort((a, b) => dueDay(a).localeCompare(dueDay(b))
        || (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1)
        || a.title.localeCompare(b.title))
}

export function planningGroups(tasks, day, view) {
    const open = tasks.filter(task => task.status !== 'DONE' && dueDay(task))
    if (view === 'today') {
        return [
            { key: 'overdue', label: 'Overdue', tasks: sortTasks(open.filter(task => dueDay(task) < day)) },
            { key: 'today', label: 'Due today', tasks: sortTasks(open.filter(task => dueDay(task) === day)) }
        ]
    }
    const groups = new Map()
    for (const task of sortTasks(open.filter(task => dueDay(task) > day))) {
        const key = dueDay(task)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(task)
    }
    return [...groups].map(([key, items]) => ({ key, label: key === nextDay(day) ? 'Tomorrow' : formatDay(key, { weekday: 'long', month: 'short', day: 'numeric', ...(key.slice(0, 4) !== day.slice(0, 4) && { year: 'numeric' }) }), tasks: items }))
}
