import ProjectsPage from './components/projects/ProjectsPage'
import { useEffect, useState } from 'react'
import Dashboard from './Dashboard'
import { useAuth } from './context/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Sidebar from './components/layout/Sidebar'
import './App.css'

function readRoute() {
  const [page, query = ''] = window.location.hash.slice(1).split('?')
  const activePage = ['dashboard', 'tasks', 'projects'].includes(page) ? page : 'dashboard'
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

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={navigate} onLogout={handleLogout} />
      <main className="main-content">
        {logoutError && <p className="dashboard-error" role="alert">{logoutError}</p>}
        {activePage === 'projects' ? (
          <ProjectsPage onOpenProject={(id) => navigate('tasks', id)} />
        ) : (
          <Dashboard key={activePage + ':' + projectId} showStats={activePage === 'dashboard'}
            initialProjectId={projectId} onOpenTasks={() => navigate('tasks')} />
        )}
      </main>
    </div>
  )
}

export default App
