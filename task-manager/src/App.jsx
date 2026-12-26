import ProjectsPage from './components/projects/ProjectsPage'
import { useEffect, useState } from 'react'
import Dashboard from './Dashboard'
import { useAuth } from './context/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Sidebar from './components/layout/Sidebar'
import './App.css'
import { useWorkspace } from './services/useWorkspace'
import './workspace.css'

function readRoute() {
  const [page, query = ''] = window.location.hash.slice(1).split('?')
  const activePage = ['dashboard', 'today', 'upcoming', 'inbox', 'tasks', 'projects'].includes(page) ? page : 'dashboard'
  return { activePage, projectId: activePage === 'tasks' ? new URLSearchParams(query).get('project') || '' : '' }
}

function App() {
  const { user, loading, logout } = useAuth()
  const [authPage, setAuthPage] = useState('login')
  const [loginEmail, setLoginEmail] = useState('')
  const [registrationNotice, setRegistrationNotice] = useState(false)
  const [route, setRoute] = useState(readRoute)
  const [logoutError, setLogoutError] = useState('')
  const { activePage, projectId } = route

  useEffect(() => {
    function onHashChange() { setRoute(readRoute()) }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function navigate(page, selectedProject = '') {
    const hash = '#' + page + (page === 'tasks' && selectedProject ? '?project=' + encodeURIComponent(selectedProject) : '')
    if (window.location.hash !== hash) window.location.hash = hash
    setRoute({ activePage: page, projectId: page === 'tasks' ? selectedProject : '' })
  }

  async function handleLogout() {
    try {
      setLogoutError('')
      await logout()
      setAuthPage('login')
      setLoginEmail('')
      setRegistrationNotice(false)
      navigate('dashboard')
    } catch (error) {
      setLogoutError(error.message || 'Unable to log out. Please try again.')
    }
  }

  function onRegistered(email) {
    setLoginEmail(email)
    setRegistrationNotice(true)
    setAuthPage('login')
  }

  if (loading) return <p role="status">Checking authentication...</p>

  if (!user) {
    return authPage === 'login' ? (
      <Login initialEmail={loginEmail} registrationNotice={registrationNotice}
        onSwitchToRegister={() => { setRegistrationNotice(false); setAuthPage('register') }} />
    ) : (
      <Register onRegistered={onRegistered} onSwitchToLogin={() => setAuthPage('login')} />
    )
  }

  return <Workspace key={user.id} activePage={activePage} projectId={projectId}
    navigate={navigate} logoutError={logoutError} handleLogout={handleLogout} />
}

function Workspace({ activePage, projectId, navigate, logoutError, handleLogout }) {
  const workspace = useWorkspace()
  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={navigate} onLogout={handleLogout} busy={workspace.pending.length > 0} />
      <main className="main-content">
        {logoutError && <p className="dashboard-error" role="alert">{logoutError}</p>}
        <div className="workspace-feedback">
          {workspace.error && <div className="dashboard-error" role="alert">{workspace.error} <button type="button" className="retry-button" onClick={workspace.reload} disabled={workspace.pending.length > 0 || workspace.loading}>Refresh data</button>{workspace.loaded && <button type="button" className="retry-button" onClick={workspace.dismiss}>Dismiss</button>}</div>}
          {workspace.pending.length > 0 ? <p className="sync-status" role="status">Saving {workspace.pending.length === 1 ? 'change' : workspace.pending.length + ' changes'}…</p> : workspace.notice && <p className="sync-status" role="status">{workspace.notice}</p>}
        </div>
        {activePage === 'projects' ? (
          <ProjectsPage workspace={workspace} onOpenProject={(id) => navigate('tasks', id)} />
        ) : (
          <Dashboard workspace={workspace} key={activePage + ':' + projectId} showStats={activePage === 'dashboard'}
            initialProjectId={activePage === 'inbox' ? 'INBOX' : projectId} dateView={['today', 'upcoming'].includes(activePage) ? activePage : ''} fixedInbox={activePage === 'inbox'} onOpenTasks={() => navigate('tasks')} onNavigate={navigate} />
        )}
      </main>
    </div>
  )
}

export default App
