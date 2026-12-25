import ProjectsPage from './components/projects/ProjectsPage'
import { useState } from 'react'
import Dashboard from './Dashboard'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Sidebar from './components/layout/Sidebar'
import './App.css'

function App() {
  const { user, loading, logout } = useAuth()
  const [authPage, setAuthPage] = useState('login')
  const [activePage, setActivePage] = useState('dashboard')

  if (loading) {
    return <p>Checking authentication...</p>
  }

  if (!user) {
    return authPage === 'login' ? (
      <Login
        onSwitchToRegister={() => setAuthPage('register')}
      />
    ) : (
      <Register
        onSwitchToLogin={() => setAuthPage('login')}
      />
    )
  }

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={logout}
      />

      <main className="main-content">
        {activePage === 'dashboard' || activePage === 'tasks' ? (
          <Dashboard showStats={activePage === 'dashboard'} />
        ) : (
          <div>
            {activePage === 'projects' ? (
              <ProjectsPage />
            ) : (
              <>
                <h1>{activePage}</h1>
                <p>This page is coming soon.</p>
              </>
            )}
          </div>
        )
        }
      </main >
    </div >
  )
}

export default App
