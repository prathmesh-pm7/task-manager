
import { useState } from 'react'
import { useAuth } from '../context/auth'
import './Login.css'

function Login({ onSwitchToRegister, initialEmail = '', registrationNotice = false }) {
    const { login } = useAuth()
    const [email, setEmail] = useState(initialEmail)
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()

        setError('')
        setSubmitting(true)

        try {
            await login(email, password)
        } catch (err) {
            setError(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <main className="auth-page">
            <section className="login-card">
                <h1>Task Manager</h1>
                <p className="auth-subtitle">
                    Welcome back. Sign in to continue.
                </p>

                {registrationNotice && <p className="auth-success" role="status">Account created successfully! Sign in to continue.</p>}
                <form onSubmit={handleSubmit}>
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => { setEmail(event.target.value); setError('') }}
                        placeholder="you@example.com"
                        required
                    />

                    <label htmlFor="password">Password</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(event) => { setPassword(event.target.value); setError('') }}
                        placeholder="Enter your password"
                        required
                    />

                    {error && (
                        <p className="auth-error" role="alert">{error}</p>
                    )}

                    <button type="submit" disabled={submitting}>
                        {submitting ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>
                <p className="auth-switch">
                    Don't have an account?{' '}
                    <button type="button" onClick={onSwitchToRegister}>
                        Create account
                    </button>
                </p>
            </section>
        </main>
    )
}

export default Login
