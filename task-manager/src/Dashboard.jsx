
import { useState, useEffect } from 'react'
import KanbanBoard from './components/KanbanBoard'

function Dashboard() {
    const [tasks, setTasks] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        const fetchTasks = async () => {
            try {
                setLoading(true)
                setError(null)

                const response = await fetch(
                    'http://localhost:5000/api/tasks',
                    {
                        credentials: 'include'
                    }
                )

                if (!response.ok) {
                    throw new Error('Failed to fetch tasks')
                }

                const data = await response.json()
                setTasks(data.tasks)

            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchTasks()
    }, [])

    return (
        <div className="dashboard">
            <h1>My Tasks</h1>
            <KanbanBoard tasks={tasks} />
        </div>
    )
}

export default Dashboard
