import assert from 'node:assert/strict'

const baseUrl = process.env.API_BASE_URL || 'http://127.0.0.1:5000/api'
const email = `task-manager-ci-${Date.now()}@example.com`
const password = 'CI-test-password-123'

async function request(path, {
    method = 'GET',
    body,
    cookie,
    expectedStatus = 200
} = {}) {
    const headers = {}

    if (body !== undefined) headers['content-type'] = 'application/json'
    if (cookie) headers.cookie = cookie

    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    })

    const text = await response.text()
    let data = {}

    try {
        data = text ? JSON.parse(text) : {}
    } catch {
        throw new Error(`Expected JSON from ${method} ${path}; received: ${text.slice(0, 200)}`)
    }

    assert.equal(
        response.status,
        expectedStatus,
        `${method} ${path} expected HTTP ${expectedStatus}, got ${response.status}: ${data.message || text}`
    )

    return { response, data }
}

async function main() {
    const health = await request('/health')
    assert.equal(health.data.status, 'healthy')

    const registration = await request('/auth/register', {
        method: 'POST',
        expectedStatus: 201,
        body: { name: 'CI Test User', email, password }
    })
    assert.equal(registration.data.user.email, email)

    // bcrypt accepts at most 72 UTF-8 bytes; login must reject longer input.
    await request('/auth/login', {
        method: 'POST',
        expectedStatus: 400,
        body: { email, password: 'x'.repeat(73) }
    })

    const login = await request('/auth/login', {
        method: 'POST',
        expectedStatus: 200,
        body: { email, password }
    })

    const setCookie = login.response.headers.get('set-cookie')
    assert.ok(setCookie, 'Login should set a session cookie')
    const cookie = setCookie.split(';', 1)[0]

    const me = await request('/auth/me', { cookie })
    assert.equal(me.data.user.email, email)

    const createdProject = await request('/projects', {
        method: 'POST',
        cookie,
        expectedStatus: 201,
        body: { name: 'CI Project', description: 'Created by the integration test' }
    })
    const projectId = createdProject.data.project.id
    assert.ok(projectId)

    const createdTask = await request('/tasks', {
        method: 'POST',
        cookie,
        expectedStatus: 201,
        body: {
            title: 'Verify full-stack flow',
            description: 'Exercise create, read, update and delete.',
            projectId,
            priority: 'HIGH',
            status: 'TODO'
        }
    })
    const taskId = createdTask.data.task.id
    assert.ok(taskId)

    const updatedTask = await request(`/tasks/${taskId}`, {
        method: 'PUT',
        cookie,
        body: { title: 'Verify full-stack flow (updated)', status: 'IN_PROGRESS' }
    })
    assert.equal(updatedTask.data.task.status, 'IN_PROGRESS')

    const taskList = await request('/tasks', { cookie })
    assert.ok(taskList.data.tasks.some((task) => task.id === taskId))

    await request(`/tasks/${taskId}`, {
        method: 'DELETE',
        cookie
    })

    const updatedProject = await request(`/projects/${projectId}`, {
        method: 'PUT',
        cookie,
        body: { name: 'CI Project Updated' }
    })
    assert.equal(updatedProject.data.project.name, 'CI Project Updated')

    await request(`/projects/${projectId}`, {
        method: 'DELETE',
        cookie
    })

    await request('/auth/logout', {
        method: 'POST',
        cookie
    })

    await request('/auth/me', {
        cookie,
        expectedStatus: 401
    })

    process.stdout.write('API integration smoke test passed.\n')
}

main().catch((error) => {
    console.error(error)
    process.exitCode = 1
})
