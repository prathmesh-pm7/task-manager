import { test, expect } from '@playwright/test'
import { emptyWorkspace, workspaceReducer, optimisticWorkspace } from '../src/services/workspaceState.js'

test('registration, quick Inbox capture, project boards, task editing, drag/drop and safe deletion', async ({ page }) => {
    test.setTimeout(90_000)
    const email = 'ui-test-' + Date.now() + '@example.com'
    const password = 'Browser-test-password-123'
    const project = 'Release QA project'
    const inboxTask = 'Inbox quick capture'
    const task = 'Verify dashboard flow'

    await page.goto('/')
    await page.getByRole('button', { name: 'Create account' }).click()
    await page.getByLabel('Full name').fill('Browser test user')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password + 'wrong')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Passwords do not match.')).toBeVisible()
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Account created successfully!', { exact: false })).toBeVisible()
    await expect(page.getByLabel('Email')).toHaveValue(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()

    // Dashboard is an overview with quick capture, not a second full board.
    await page.getByLabel('Quick capture').fill(inboxTask)
    await page.getByRole('button', { name: 'Add to Inbox' }).click()
    await expect(page.getByRole('heading', { name: inboxTask })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Recent tasks' })).toBeVisible()
    await page.getByRole('button', { name: 'Open task board' }).click()
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible()
    await expect(page.getByRole('heading', { name: inboxTask })).toBeVisible()

    // A new project can be created and opened as a pre-filtered board.
    await page.getByRole('button', { name: 'Projects', exact: true }).click()
    await page.getByLabel('Project name').fill(project)
    await page.getByLabel('Description (optional)').fill('Test project description')
    await page.getByRole('button', { name: 'Create project' }).click()
    const projectCard = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: project, exact: true }) })
    await expect(projectCard).toBeVisible()
    await projectCard.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Project name').fill(project + ' edited')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('heading', { name: project + ' edited', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Open tasks for ' + project + ' edited' }).click()
    await expect(page.getByRole('heading', { name: project + ' edited', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: inboxTask })).toHaveCount(0)
    await page.getByRole('button', { name: '+ Create task', exact: true }).click()
    await expect(page.getByLabel('Project (optional)')).not.toHaveValue('')
    await page.getByLabel('Task title').fill(task)
    await page.getByLabel('Description', { exact: true }).fill('A searchable QA description')
    await page.getByLabel('Project (optional)').selectOption({ label: project + ' edited' })
    await page.getByLabel('Priority', { exact: true }).selectOption('HIGH')
    await page.getByLabel('Due date').fill('2027-01-15')
    await page.getByRole('dialog').getByRole('button', { name: 'Create task', exact: true }).click()
    await expect(page.getByRole('heading', { name: task, exact: true })).toBeVisible()

    // Filters, select fallback and drag-and-drop update the persisted state.
    await page.getByLabel('Search tasks').fill('not present')
    await expect(page.getByText('No matching tasks')).toBeVisible()
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await page.getByLabel('Filter by priority').selectOption('LOW')
    await expect(page.getByText('No matching tasks')).toBeVisible()
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await page.getByLabel('Filter by project').selectOption('INBOX')
    await expect(page.getByRole('heading', { name: inboxTask, exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: task, exact: true })).toHaveCount(0)
    await page.getByLabel('Filter by project').selectOption('ALL')
    await page.getByLabel('Change status for ' + task).selectOption('IN_PROGRESS')
    const progressColumn = page.locator('[data-column-status="IN_PROGRESS"]')
    await expect(progressColumn.getByRole('heading', { name: task, exact: true })).toBeVisible()
    await page.getByLabel('Filter by status').selectOption('DONE')
    await expect(page.getByText('No matching tasks')).toBeVisible()
    await page.getByRole('button', { name: 'Clear filters' }).click()
    const card = page.locator('.task-card').filter({ has: page.getByRole('heading', { name: task, exact: true }) })
    await expect(card).toHaveAttribute('aria-busy', 'false')
    await card.dragTo(page.locator('[data-column-status="DONE"]'))
    await expect(page.locator('[data-column-status="DONE"]').getByRole('heading', { name: task, exact: true })).toBeVisible()
    await expect(card).toHaveAttribute('aria-busy', 'false')
    await card.getByLabel('Actions for ' + task).click()
    await card.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Task title').fill(task + ' edited')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('heading', { name: task + ' edited', exact: true })).toBeVisible()
    await expect(page.locator('.task-card').filter({ has: page.getByRole('heading', { name: task + ' edited', exact: true }) })).toHaveAttribute('aria-busy', 'false')
    await page.reload()
    // Reload keeps the selected project board, as well as the saved task.
    await expect(page.getByRole('heading', { name: task + ' edited', exact: true })).toBeVisible()

    const editedCard = page.locator('.task-card').filter({ has: page.getByRole('heading', { name: task + ' edited', exact: true }) })
    await editedCard.getByLabel('Actions for ' + task + ' edited').click()
    await editedCard.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Delete task?' })).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
    await expect(editedCard).toBeVisible()
    await editedCard.getByLabel('Actions for ' + task + ' edited').click()
    await editedCard.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(editedCard).toHaveCount(0)

    await page.getByRole('button', { name: 'Projects', exact: true }).click()
    const editedProject = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: project + ' edited', exact: true }) })
    await editedProject.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Delete project?' })).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(editedProject).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Inbox', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Logout' }).click()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})

test('optimistic task and project changes appear before the server responds and roll back independently', async ({ page }) => {
    test.setTimeout(90_000)
    const password = 'Browser-test-password-123'
    await page.goto('/')
    await page.getByRole('button', { name: 'Create account' }).click()
    await page.getByLabel('Full name').fill('Optimistic UI test')
    await page.getByLabel('Email').fill('optimistic-' + Date.now() + '@example.com')
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Account created successfully!', { exact: false })).toBeVisible()
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByLabel('Quick capture')).toBeVisible()

    // Pause a real request so the test cannot confuse server success with optimism.
    async function hold(method, url, shouldFail = false) {
        let release
        let arrived
        let completed
        const handled = new Promise(resolve => { completed = resolve })
        const gate = new Promise(resolve => { release = resolve })
        const incoming = new Promise(resolve => { arrived = resolve })
        const handler = async route => {
            if (route.request().method() !== method) return route.continue()
            arrived()
            await gate
            try {
                if (shouldFail) await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Test server failure.' }) })
                else await route.continue()
            } finally { completed() }
        }
        await page.route(url, handler)
        return { incoming, async finish() { release(); await handled; await page.unroute(url, handler) } }
    }

    const create = await hold('POST', '**/api/tasks')
    await page.getByLabel('Quick capture').fill('Optimistic task')
    await page.getByRole('button', { name: 'Add to Inbox' }).click()
    await create.incoming
    await expect(page.getByRole('heading', { name: 'Optimistic task' })).toBeVisible()
    await expect(page.getByText('Saving change…')).toBeVisible()
    await page.getByRole('button', { name: 'Open task board' }).click()
    const taskCard = page.locator('.task-card').filter({ has: page.getByRole('heading', { name: 'Optimistic task' }) })
    await expect(taskCard).toHaveAttribute('aria-busy', 'true')
    await create.finish()
    await expect(taskCard).toHaveAttribute('aria-busy', 'false')
    const taskId = await taskCard.getAttribute('data-task-id')
    expect(taskId.startsWith('local-')).toBe(false)

    const failedMove = await hold('PUT', '**/api/tasks/' + taskId, true)
    await page.getByLabel('Change status for Optimistic task').selectOption('IN_PROGRESS')
    await failedMove.incoming
    await expect(page.locator('[data-column-status="IN_PROGRESS"]').getByRole('heading', { name: 'Optimistic task' })).toBeVisible()
    await failedMove.finish()
    await expect(page.getByRole('alert')).toContainText('Change rolled back')
    await expect(page.locator('[data-column-status="TODO"]').getByRole('heading', { name: 'Optimistic task' })).toBeVisible()
    await expect(taskCard).toHaveAttribute('aria-busy', 'false')

    const failedCreate = await hold('POST', '**/api/tasks', true)
    await page.getByRole('button', { name: '+ Create task', exact: true }).click()
    await page.getByLabel('Task title').fill('Unsaved draft')
    await page.getByRole('dialog').getByRole('button', { name: 'Create task', exact: true }).click()
    await failedCreate.incoming
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Unsaved draft' })).toBeVisible()
    await failedCreate.finish()
    await expect(page.getByRole('heading', { name: 'Unsaved draft' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Restore unsaved task draft' }).click()
    await expect(page.getByLabel('Task title')).toHaveValue('Unsaved draft')
    await page.getByRole('button', { name: 'Close task form' }).click()

    const failedDelete = await hold('DELETE', '**/api/tasks/' + taskId, true)
    await taskCard.getByLabel('Actions for Optimistic task').click()
    await taskCard.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await failedDelete.incoming
    await expect(taskCard).toHaveCount(0)
    await failedDelete.finish()
    await expect(taskCard).toBeVisible()

    await page.getByRole('button', { name: 'Projects', exact: true }).click()
    const projectCreate = await hold('POST', '**/api/projects')
    await page.getByLabel('Project name').fill('Optimistic project')
    await page.getByRole('button', { name: 'Create project' }).click()
    await projectCreate.incoming
    const project = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: 'Optimistic project' }) })
    await expect(project).toHaveAttribute('aria-busy', 'true')
    await projectCreate.finish()
    await expect(project).toHaveAttribute('aria-busy', 'false')
    const failedProject = await hold('DELETE', '**/api/projects/*', true)
    await project.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await failedProject.incoming
    await expect(project).toHaveCount(0)
    await failedProject.finish()
    await expect(project).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('Change rolled back')

    // Persisted server state is independent from the rolled-back attempts.
    await page.getByRole('button', { name: 'My Tasks', exact: true }).click()
    await page.reload()
    await expect(page.locator('[data-column-status="TODO"]').getByRole('heading', { name: 'Optimistic task' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Unsaved draft' })).toHaveCount(0)
    // Responsive layout avoids horizontal overflow.
    await page.setViewportSize({ width: 375, height: 812 })
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible()
    expect(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth)).toBe(true)
})

test('optimistic layers reconcile temporary IDs and independent concurrent mutations', () => {
    let state = workspaceReducer(emptyWorkspace, { type: 'loaded', tasks: [], projects: [] })
    const create = (id, title) => ({ entity: 'task', action: 'create', id, payload: { title, projectId: null }, createdAt: '2026-12-26' })
    const first = create('local-first', 'First')
    const second = create('local-second', 'Second')
    state = workspaceReducer(state, { type: 'start', op: first })
    state = workspaceReducer(state, { type: 'start', op: second })
    expect(optimisticWorkspace(state).projects[0]._count.tasks).toBe(2)
    const task = { id: 'actual-second', title: 'Second', projectId: 'inbox-server', project: { id: 'inbox-server', name: 'Inbox' }, status: 'TODO', priority: 'MEDIUM' }
    state = workspaceReducer(state, { type: 'success', op: second, result: { task } })
    expect(optimisticWorkspace(state).projects).toHaveLength(1)
    expect(optimisticWorkspace(state).projects[0]._count.tasks).toBe(2)
    state = workspaceReducer(state, { type: 'failure', op: first, error: 'failed' })
    expect(optimisticWorkspace(state).tasks.map(item => item.id)).toEqual([task.id])
    const project = { id: 'project', name: 'A project' }
    const existing = { ...task, id: 'project-task', projectId: project.id, project }
    state = workspaceReducer(state, { type: 'loaded', tasks: [task, existing], projects: [project, { ...task.project, isInbox: true }] })
    const rename = { entity: 'project', action: 'edit', id: project.id, payload: { name: 'New name' } }
    state = workspaceReducer(state, { type: 'start', op: rename })
    expect(optimisticWorkspace(state).tasks.find(item => item.id === existing.id).project.name).toBe('New name')
    state = workspaceReducer(state, { type: 'success', op: rename, result: { project: { ...project, name: 'New name' } } })
    const remove = { entity: 'project', action: 'delete', id: project.id, payload: {} }
    state = workspaceReducer(state, { type: 'start', op: remove })
    expect(optimisticWorkspace(state).tasks.map(item => item.id)).toEqual([task.id])
    state = workspaceReducer(state, { type: 'failure', op: remove, error: 'failed' })
    expect(optimisticWorkspace(state).tasks).toHaveLength(2)
})
