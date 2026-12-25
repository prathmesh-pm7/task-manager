
import { useEffect, useState } from 'react'
import { AuthContext } from './auth'
import { apiRequest } from '../services/api'

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    // Check whether a valid session already exists
    useEffect(() => {
        async function checkAuth() {
            try {
                const data = await apiRequest('/auth/me')
                setUser(data.user)
            } catch {
                setUser(null)
            } finally {
                setLoading(false)
            }
        }

        checkAuth()
    }, [])

    // Login
    async function login(email, password) {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        })

        setUser(data.user)
        return data
    }

    // Register
    async function register(name, email, password) {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        })

        return data
    }

    // Logout
    async function logout() {
        await apiRequest('/auth/logout', {
            method: 'POST'
        })

        setUser(null)
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                register,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

