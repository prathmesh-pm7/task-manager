import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'
import './ProjectsPage.css'
import ConfirmDialog from '../common/ConfirmDialog'

function ProjectsPage({ onOpenProject }) {
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [editingProject, setEditingProject] = useState(null)
    const [deleteProject, setDeleteProject] = useState(null)
    const [deleting, setDeleting] = useState(false)

    async function loadProjects() {
        try {
            const data = await apiRequest('/projects')
            setError('')
            setProjects(data.projects || [])
        } catch (err) {
            setError(err.message || 'Unable to load projects.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        let active = true
        apiRequest('/projects')
            .then(data => { if (active) setProjects(data.projects || []) })
            .catch(err => { if (active) setError(err.message || 'Unable to load projects.') })
            .finally(() => { if (active) setLoading(false) })
        return () => { active = false }
    }, [])

    function resetForm() {
        setName('')
        setDescription('')
        setEditingProject(null)
    }

    function startEditing(project) {
        setEditingProject(project)
        setName(project.name)
        setDescription(project.description || '')
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    async function handleSubmit(event) {
        event.preventDefault()
        if (!name.trim()) return

        try {
            setSaving(true)
            setError('')
            await apiRequest(
                editingProject ? `/projects/${editingProject.id}` : '/projects',
                {
                    method: editingProject ? 'PUT' : 'POST',
                    body: JSON.stringify({ name: name.trim(), description: description.trim() })
                }
            )
            resetForm()
            await loadProjects()
        } catch (err) {
            setError(err.message || 'Unable to save project.')
        } finally {
            setSaving(false)
        }
    }

    async function confirmDelete() {
        if (!deleteProject || deleting) return
        const project = deleteProject
        try {
            setDeleting(true)
            setError('')
            await apiRequest(`/projects/${project.id}`, { method: 'DELETE' })
            setProjects(current => current.filter(item => item.id !== project.id))
            if (editingProject?.id === project.id) resetForm()
        } catch (err) {
            setError(err.message || 'Unable to delete project.')
        } finally {
            setDeleting(false)
            setDeleteProject(null)
        }
    }

    return (
        <section className="projects-page">
            <header className="projects-header">
                <div>
                    <h1>Projects</h1>
                    <p>Group related tasks and keep each piece of work organized.</p>
                </div>
            </header>

            <form className="project-create-form" onSubmit={handleSubmit}>
                <div>
                    <h2>{editingProject ? 'Edit project' : 'Create a project'}</h2>
                    <p>{editingProject ? 'Update the name or description for this project.' : 'Projects are optional. Use them to group related work.'}</p>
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
                <div className="project-form-actions">
                    <button type="submit" disabled={saving || !name.trim()}>
                        {saving ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
                    </button>
                    {editingProject && (
                        <button type="button" className="project-cancel-button" onClick={resetForm}>Cancel</button>
                    )}
                </div>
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
                    <p>Create a project to group related tasks, or use Inbox to capture them first.</p>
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
                            <div className="project-card-actions">
                                <button type="button" className="project-open-button" aria-label={'Open tasks for ' + project.name}
                                    onClick={() => onOpenProject(project.isInbox ? 'INBOX' : project.id)}>Open tasks</button>
                                {!project.isInbox && <>
                                    <button type="button" onClick={() => startEditing(project)}>Edit</button>
                                    <button type="button" className="project-remove-button" onClick={() => setDeleteProject(project)}>Delete</button>
                                </>}
                            </div>
                        </article>
                    ))}
                </div>
            )}
            {deleteProject && <ConfirmDialog title="Delete project?"
                description={`Delete "${deleteProject.name}" and its ${deleteProject._count?.tasks ?? 0} task(s)? This cannot be undone.`}
                busy={deleting} onCancel={() => setDeleteProject(null)} onConfirm={confirmDelete} />}
        </section>
    )
}

export default ProjectsPage
