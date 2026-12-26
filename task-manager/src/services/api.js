const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export async function apiRequest(endpoint, options = {}) {
    let response

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            credentials: 'include',
            headers: {
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        })
    } catch {
        throw new Error('Could not reach the server. Check your connection and try again.')
    }

    const contentType = response.headers.get('content-type') || ''
    const data = contentType.includes('application/json')
        ? await response.json()
        : null

    if (!response.ok) {
        const message = response.status === 401 && !endpoint.startsWith('/auth/')
            ? 'Your session has ended. Sign out and sign in again.'
            : data?.message || `Request failed (${response.status}). Please try again.`
        throw new Error(message)
    }

    if (!data || typeof data !== 'object') {
        throw new Error('The server returned an unexpected response. Please try again.')
    }
    return data
}
