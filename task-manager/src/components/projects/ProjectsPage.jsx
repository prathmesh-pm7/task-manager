import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'

function ProjectsPage() {
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function fetchProjects() {
            try {
                const data = await apiRequest('/projects')
                setProjects(data.projects)
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchProjects()
    }, [])

    if (loading) {
        return <p>Loading projects...</p>
    }

    if (error) {
        return <p>Error: {error}</p>
    }

    return (
        <section>
            <h1>My Projects</h1>
            <p>Manage all your projects in one place.</p>

            {projects.length === 0 ? (
                <p>No projects yet. Create your first project soon!</p>
            ) : (
                <div>
                    {projects.map((project) => (
                        <article key={project.id}>
                            <h3>{project.name}</h3>
                            <p>{project.description || 'No description'}</p>
                        </article>
                    ))}
                </div>
            )}
        </section>
    )
}

export default ProjectsPage