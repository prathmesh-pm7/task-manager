import assert from 'node:assert/strict'

const baseUrl = process.env.API_BASE_URL || 'http://127.0.0.1:5000/api'
const email = `task-manager-ci-${Date.now()}@example.com`
const otherEmail = `other-${email}`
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
    let data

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
    await request('/projects', { expectedStatus: 401 })
    await request('/auth/me', { cookie: 'session=j%3A%7B%22bad%22%3Atrue%7D', expectedStatus: 401 })
    await request('/auth/register', { method: 'POST', body: null, expectedStatus: 400 })
    const health = await request('/health')
    assert.equal(health.data.status, 'healthy')

    const registration = await request('/auth/register', {
        method: 'POST',
        expectedStatus: 201,
        body: { name: 'CI Test User', email, password }
    })
    assert.equal(registration.data.user.email, email)
    assert.ok(!('passwordHash' in registration.data.user))
    await request('/auth/register', { method: 'POST', body: { name: 'Duplicate', email, password }, expectedStatus: 409 })
    await request('/auth/login', { method: 'POST', body: { email, password: 'wrong-password' }, expectedStatus: 401 })
    await request('/auth/register', { method: 'POST', body: { name: 'Other test user', email: otherEmail, password }, expectedStatus: 201 })
    const otherLogin = await request('/auth/login', { method: 'POST', body: { email: otherEmail, password } })
    const otherCookie = otherLogin.response.headers.get('set-cookie').split(';', 1)[0]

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
    assert.match(setCookie, /HttpOnly/i)
    assert.match(setCookie, /SameSite=Lax/i)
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
    for (const method of ['GET', 'PUT', 'DELETE']) {
        await request(`/projects/${projectId}`, { method, cookie: otherCookie, body: method === 'PUT' ? { name: 'Forbidden' } : undefined, expectedStatus: 404 })
    }
    await request('/tasks', { method: 'POST', cookie: otherCookie, body: { title: 'Forbidden', projectId }, expectedStatus: 404 })
    const otherProjects = await request('/projects', { cookie: otherCookie })
    assert.equal(otherProjects.data.count, 0)
    for (const dueDate of [123, '2026-02-30', 'bad-date']) {
        await request('/tasks', { method: 'POST', cookie, body: { title: 'Invalid date', projectId, dueDate }, expectedStatus: 400 })
    }

    const createdTask = await request('/tasks', {
        method: 'POST',
        cookie,
        expectedStatus: 201,
        body: {
            title: 'Verify full-stack flow',
            description: 'Exercise create, read, update and delete.',
            projectId,
            priority: 'HIGH',
            status: 'TODO',
            dueDate: '2027-01-15'
        }
    })
    const taskId = createdTask.data.task.id
    assert.ok(taskId)
    assert.equal(createdTask.data.task.dueDate.slice(0, 10), '2027-01-15')
    for (const method of ['GET', 'PUT', 'DELETE']) {
        await request(`/tasks/${taskId}`, { method, cookie: otherCookie, body: method === 'PUT' ? { status: 'DONE' } : undefined, expectedStatus: 404 })
    }
    const otherTasks = await request('/tasks', { cookie: otherCookie })
    assert.equal(otherTasks.data.count, 0)
    await request(`/tasks/${taskId}`, { method: 'PUT', cookie, body: { dueDate: '2026-02-30' }, expectedStatus: 400 })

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

    const cascadeTask = await request('/tasks', { method: 'POST', cookie, body: { title: 'Cascade test', projectId }, expectedStatus: 201 })
    await request(`/projects/${projectId}`, {
        method: 'DELETE',
        cookie
    })
    await request(`/tasks/${cascadeTask.data.task.id}`, { cookie, expectedStatus: 404 })
    // Standalone tasks are captured in one private, built-in Inbox.
    const inboxTask = await request('/tasks', { method: 'POST', cookie, expectedStatus: 201, body: { title: 'Inbox capture' } })
    const inboxTask2 = await request('/tasks', { method: 'POST', cookie, expectedStatus: 201, body: { title: 'Second capture', projectId: null } })
    const inboxId = inboxTask.data.task.projectId
    assert.equal(inboxTask.data.task.project.name, 'Inbox')
    assert.equal(inboxTask2.data.task.projectId, inboxId)
    const inboxProjects = await request('/projects', { cookie })
    assert.equal(inboxProjects.data.projects.filter(project => project.isInbox).length, 1)
    assert.equal(inboxProjects.data.projects.find(project => project.isInbox)._count.tasks, 2)
    await request('/projects/' + inboxId, { method: 'PUT', cookie, expectedStatus: 409, body: { name: 'Rename Inbox' } })
    await request('/projects/' + inboxId, { method: 'DELETE', cookie, expectedStatus: 409 })
    await request('/projects/' + inboxId, { cookie: otherCookie, expectedStatus: 404 })
    await request('/tasks', { method: 'POST', cookie: otherCookie, expectedStatus: 404, body: { title: 'Forbidden Inbox', projectId: inboxId } })
    const otherInboxTask = await request('/tasks', { method: 'POST', cookie: otherCookie, expectedStatus: 201, body: { title: 'Other Inbox' } })
    assert.notEqual(otherInboxTask.data.task.projectId, inboxId)
    await request('/tasks/' + inboxTask.data.task.id, { method: 'PUT', cookie, body: { projectId: otherInboxTask.data.task.projectId }, expectedStatus: 404 })

    const destination = await request('/projects', { method: 'POST', cookie, expectedStatus: 201, body: { name: 'Move destination' } })
    const moved = await request('/tasks/' + inboxTask.data.task.id, { method: 'PUT', cookie, body: { projectId: destination.data.project.id } })
    assert.equal(moved.data.task.projectId, destination.data.project.id)
    const movedBack = await request('/tasks/' + inboxTask.data.task.id, { method: 'PUT', cookie, body: { projectId: null } })
    assert.equal(movedBack.data.task.projectId, inboxId)
    await request('/projects/' + destination.data.project.id, { method: 'DELETE', cookie })
    await request('/tasks/' + inboxTask.data.task.id, { method: 'DELETE', cookie })
    await request('/tasks/' + inboxTask2.data.task.id, { method: 'DELETE', cookie })
    await request('/tasks/' + otherInboxTask.data.task.id, { method: 'DELETE', cookie: otherCookie })

    await request('/auth/logout', { method: 'POST', cookie: otherCookie })

    await request('/auth/logout', {
        method: 'POST',
        cookie
    })

    await request('/auth/me', {
        cookie,
        expectedStatus: 401
    })

    // Logout remains safe and successful when the session was revoked,
    // the browser's cookie is missing, or the cookie has an invalid shape.
    for (const staleCookie of [cookie, undefined, 'session=not-a-session']) {
        const logout = await request('/auth/logout', { method: 'POST', cookie: staleCookie })
        assert.match(logout.response.headers.get('set-cookie') || '', /^session=;/i)
    }
    await request('/auth/me', { cookie, expectedStatus: 401 })

    // Exercise rate limiting only against isolated CI/local test databases.
    if (!process.env.API_BASE_URL) {
        const blockedEmail = `blocked-${email}`
        for (let i = 0; i < 8; i++) {
            await request('/auth/login', { method: 'POST', body: { email: blockedEmail, password: 'invalid-password' }, expectedStatus: 401 })
        }
        const blocked = await request('/auth/login', { method: 'POST', body: { email: blockedEmail, password: 'invalid-password' }, expectedStatus: 429 })
        assert.ok(Number(blocked.response.headers.get('retry-after')) > 0)
    }
    process.stdout.write('API integration smoke test passed.\n')
}

main().catch((error) => {
    console.error(error)
    process.exitCode = 1
})
