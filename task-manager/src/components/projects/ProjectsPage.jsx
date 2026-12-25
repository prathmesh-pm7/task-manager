import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'
import './ProjectsPage.css'

function ProjectsPage() {
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')

    const loadProjects = useCallback(async () => {
        try {
            setError('')
            const data = await apiRequest('/projects')
            setProjects(data.projects || [])
        } catch (err) {
            setError(err.message || 'Unable to load projects.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadProjects()
    }, [loadProjects])

    async function handleSubmit(event) {
        event.preventDefault()
        if (!name.trim()) return

        try {
            setSaving(true)
            setError('')
            await apiRequest('/projects', {
                method: 'POST',
                body: JSON.stringify({ name: name.trim(), description: description.trim() })
            })
            setName('')
            setDescription('')
            await loadProjects()
        } catch (err) {
            setError(err.message || 'Unable to create project.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <section className="projects-page">
            <header className="projects-header">
                <div>
                    <p className="dashboard-eyebrow">YOUR WORKSPACE</p>
                    <h1>Projects</h1>
                    <p>Group related tasks and keep each piece of work organized.</p>
                </div>
            </header>

            <form className="project-create-form" onSubmit={handleSubmit}>
                <div>
                    <h2>Create a project</h2>
                    <p>Start with a name. You can add tasks to it from your task board.</p>
                </div>
                <label>
                    <span>Project name</span>
                    <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Portfolio website"
                        maxLength={100}
                        required
                    />
                </label>
                <label>
                    <span>Description (optional)</span>
                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="What is this project about?"
                        maxLength={500}
                        rows={3}
                    />
                </label>
                <button type="submit" disabled={saving || !name.trim()}>
                    {saving ? 'Creating...' : 'Create project'}
                </button>
            </form>

            {error && <p className="dashboard-error" role="alert">{error}</p>}

            <div className="projects-list-heading">
                <h2>Your projects</h2>
                <span>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>
            </div>

            {loading ? (
                <p className="dashboard-message">Loading projects...</p>
            ) : projects.length === 0 ? (
                <div className="dashboard-empty">
                    <h2>No projects yet</h2>
                    <p>Create your first project above to start organizing tasks.</p>
                </div>
            ) : (
                <div className="projects-grid">
                    {projects.map((project) => (
                        <article className="project-card" key={project.id}>
                            <div className="project-card-mark" aria-hidden="true">{project.name.slice(0, 1).toUpperCase()}</div>
                            <h3>{project.name}</h3>
                            <p>{project.description || 'No description added.'}</p>
                            <footer>
                                <span>{project._count?.tasks ?? 0} tasks</span>
                                <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
                            </footer>
                        </article>
                    ))}
                </div>
            )}
        </section>
    )
}

export default ProjectsPage
