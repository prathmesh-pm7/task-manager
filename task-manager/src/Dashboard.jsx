
import { useState, useEffect } from 'react'
import { apiRequest } from './services/api'
import KanbanBoard from './components/tasks/KanbanBoard'
import TaskForm from './components/tasks/TaskForm'
import './Dashboard.css'

function Dashboard() {
    const [tasks, setTasks] = useState([])
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [refreshKey, setRefreshKey] = useState(0)
    const [isFormOpen, setIsFormOpen] = useState(false)

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true)
                setError(null)

                const [taskData, projectData] = await Promise.all([
                    apiRequest('/tasks'),
                    apiRequest('/projects')
                ])

                setTasks(taskData.tasks)
                setProjects(projectData.projects)
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchDashboardData()
    }, [refreshKey])
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setIsFormOpen(false)
            }
        }

        window.addEventListener('keydown', handleEscape)

        return () => {
            window.removeEventListener('keydown', handleEscape)
        }
    }, [])
    useEffect(() => {
        if (!isFormOpen) return

        document.body.style.overflow = 'hidden'

        return () => {
            document.body.style.overflow = ''
        }
    }, [isFormOpen])
    const handleTaskCreated = () => {
        setIsFormOpen(false)
        setRefreshKey((previousKey) => previousKey + 1)
    }

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>My Tasks</h1>
                    <p>Organize your work and track your progress.</p>
                </div>

                <button
                    className="create-task-button"
                    onClick={() => setIsFormOpen(true)}
                >
                    + Create Task
                </button>
            </div>

            {loading && <p>Loading tasks...</p>}

            {error && <p className="error-message">{error}</p>}

            {!loading && !error && (
                <KanbanBoard tasks={tasks} />
            )}


            {isFormOpen && (
                <div
                    className="modal-overlay"
                    onClick={() => setIsFormOpen(false)}
                >
                    <div
                        className="task-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="task-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="modal-close"
                            aria-label="Close task form"
                            onClick={() => setIsFormOpen(false)}
                        >
                            ×
                        </button>

                        <TaskForm
                            projects={projects}
                            onTaskCreated={handleTaskCreated}
                        />
                    </div>
                </div>
            )}

        </div>
    )
}

export default Dashboard
