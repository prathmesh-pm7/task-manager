
import { useState } from 'react'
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
        <h1>Welcome, {user.name}!</h1>
        <p>You are viewing the {activePage} page.</p>
      </main>
    </div>
  )
}

export default App
