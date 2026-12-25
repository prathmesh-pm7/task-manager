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
        throw new Error(data?.message || `Request failed (${response.status}). Please try again.`)
    }

    if (!data || typeof data !== 'object') {
        throw new Error('The server returned an unexpected response. Please try again.')
    }
    return data
}
