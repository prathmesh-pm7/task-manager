import { useState } from 'react'
import './ProjectsPage.css'
import ConfirmDialog from '../common/ConfirmDialog'

function ProjectsPage({ workspace, onOpenProject }) {
    const { projects, loading, loaded, pendingIds, pending, mutate } = workspace
    const saving = !loaded || loading || pending.length > 0
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [editingProject, setEditingProject] = useState(null)
    const [deleteProject, setDeleteProject] = useState(null)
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
        if (!name.trim() || saving) return
        const saved = await mutate('project', editingProject ? 'edit' : 'create', editingProject?.id,
            { name: name.trim(), description: description.trim() }, 'Project saved.')
        if (saved) resetForm()
    }

    function confirmDelete() {
        if (!deleteProject || saving) return
        const project = deleteProject
        setDeleteProject(null)
        if (editingProject?.id === project.id) resetForm()
        return mutate('project', 'delete', project.id, {}, 'Project deleted.')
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
                        value={name} disabled={saving}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Portfolio website"
                        maxLength={100}
                        required
                    />
                </label>
                <label>
                    <span>Description (optional)</span>
                    <textarea
                        value={description} disabled={saving}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="What is this project about?"
                        maxLength={500}
                        rows={3}
                    />
                </label>
                <div className="project-form-actions">
                    <button type="submit" disabled={saving || !name.trim()}>
                        {workspace.projectBusy ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
                    </button>
                    {editingProject && (
                        <button type="button" className="project-cancel-button" disabled={saving} onClick={resetForm}>Cancel</button>
                    )}
                </div>
            </form>


            <div className="projects-list-heading">
                <h2>Your projects</h2>
                <span>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>
            </div>

            {loading ? (
                <p className="dashboard-message">Loading projects...</p>
            ) : !loaded ? <p className="dashboard-message">Workspace data is unavailable. Refresh to try again.</p> : projects.length === 0 ? (
                <div className="dashboard-empty">
                    <h2>No projects yet</h2>
                    <p>Create a project to group related tasks, or use Inbox to capture them first.</p>
                </div>
            ) : (
                <div className="projects-grid">
                    {projects.map((project) => (
                        <article className="project-card" key={project.id} aria-busy={pendingIds.includes(project.id)}>
                            <div className="project-card-mark" aria-hidden="true">{project.name.slice(0, 1).toUpperCase()}</div>
                            <h3>{project.name}</h3>
                            <p>{project.description || 'No description added.'}</p>
                            <footer>
                                <span>{project._count?.tasks ?? 0} tasks</span>
                                <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
                            </footer>
                            <div className="project-card-actions">
                                <button type="button" className="project-open-button" aria-label={'Open tasks for ' + project.name}
                                    disabled={pendingIds.includes(project.id) || project.id === "local-inbox"} onClick={() => onOpenProject(project.isInbox ? 'INBOX' : project.id)}>Open tasks</button>
                                {!project.isInbox && <>
                                    <button type="button" disabled={saving} onClick={() => startEditing(project)}>Edit</button>
                                    <button type="button" className="project-remove-button" disabled={saving} onClick={() => setDeleteProject(project)}>Delete</button>
                                </>}
                            </div>
                        </article>
                    ))}
                </div>
            )}
            {deleteProject && <ConfirmDialog title="Delete project?"
                description={`Delete "${deleteProject.name}" and its ${deleteProject._count?.tasks ?? 0} task(s)? This cannot be undone.`}
                busy={saving} onCancel={() => setDeleteProject(null)} onConfirm={confirmDelete} />}
        </section>
    )
}

export default ProjectsPage
