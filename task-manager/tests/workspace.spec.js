import { test, expect } from '@playwright/test'
import { emptyWorkspace, workspaceReducer, optimisticWorkspace } from '../src/services/workspaceState.js'
import { localDay, nextDay, planningGroups } from '../src/services/planning.js'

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
    // Frosted Light must be consistent with the approved mockup, not the OS theme.
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
    await expect(page.getByRole('heading', { name: 'Workspace overview' })).toHaveCSS('color', 'rgb(25, 37, 55)')
    await expect(page.getByRole('button', { name: '+ Create task', exact: true })).toHaveCSS('background-color', 'rgb(64, 94, 195)')
    await expect(page.locator('.stat-card').first()).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.64)')
    await expect(page.locator('.sidebar-link.active svg')).toBeVisible()

    // Dashboard is an overview with quick capture, not a second full board.
    await page.getByLabel('Quick capture').fill(inboxTask)
    await page.getByRole('button', { name: 'Add to Inbox' }).click()
    await expect(page.getByRole('heading', { name: inboxTask })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Recent tasks' })).toBeVisible()
    await page.getByRole('button', { name: 'Complete ' + inboxTask, exact: true }).click()
    await expect(page.getByRole('button', { name: 'Reopen ' + inboxTask, exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Task moved to Completed.')
    await page.getByRole('button', { name: 'Reopen ' + inboxTask, exact: true }).click()
    await expect(page.getByRole('button', { name: 'Complete ' + inboxTask, exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Task moved to To do.')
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
    await expect(page.getByRole('dialog')).toHaveCSS('color-scheme', 'light')
    await expect(page.getByLabel('Task title')).toHaveCSS('color', 'rgb(25, 37, 55)')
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

test('planning groups use calendar dates, not UTC instants, and omit completed and undated tasks', () => {
    const tasks = [
        { id: 'overdue', title: 'Overdue', dueDate: '2026-12-25T00:00:00.000Z', status: 'TODO', priority: 'HIGH' },
        { id: 'today', title: 'Today', dueDate: '2026-12-26T00:00:00.000Z', status: 'IN_PROGRESS', priority: 'MEDIUM' },
        { id: 'tomorrow', title: 'Tomorrow', dueDate: '2026-12-27', status: 'TODO', priority: 'LOW' },
        { id: 'future', title: 'Future', dueDate: '2027-01-01', status: 'TODO', priority: 'HIGH' },
        { id: 'completed', title: 'Completed', dueDate: '2026-12-26', status: 'DONE' },
        { id: 'undated', title: 'Undated', dueDate: null, status: 'TODO' }
    ]
    const today = localDay(new Date(2026, 11, 26, 23, 59))
    expect(today).toBe('2026-12-26')
    expect(nextDay('2026-12-31')).toBe('2027-01-01')
    expect(nextDay('2028-02-28')).toBe('2028-02-29')
    expect(planningGroups(tasks, today, 'today').map(group => group.tasks.map(task => task.id))).toEqual([['overdue'], ['today']])
    expect(planningGroups(tasks, today, 'upcoming').map(group => group.tasks.map(task => task.id))).toEqual([['tomorrow'], ['future']])
    expect(planningGroups(tasks, '2026-12-27', 'today').map(group => group.tasks.map(task => task.id))).toEqual([['overdue', 'today'], ['tomorrow']])
})

test('Today, Upcoming and Inbox support planning, optimistic completion, and rescheduling', async ({ page }) => {
    test.setTimeout(90_000)
    const email = 'planning-' + Date.now() + '@example.com'
    const password = 'Browser-test-password-123'
    const today = await page.evaluate(() => {
        const date = new Date()
        return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
    })
    const tomorrow = nextDay(today)
    const prior = new Date(today + 'T00:00:00.000Z')
    prior.setUTCDate(prior.getUTCDate() - 1)
    const yesterday = prior.toISOString().slice(0, 10)
    await page.goto('/')
    await page.getByRole('button', { name: 'Create account' }).click()
    await page.getByLabel('Full name').fill('Planning UI test')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Account created successfully!', { exact: false })).toBeVisible()
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
    await page.getByLabel('Quick capture').fill('Unscheduled task')
    await page.getByRole('button', { name: 'Add to Inbox' }).click()
    await expect(page.getByText('Task added to Inbox.')).toBeVisible()

    await page.getByRole('button', { name: 'Today', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible()
    await expect(page.getByText('You’re all caught up.')).toBeVisible()
    await page.getByRole('button', { name: '+ Create task', exact: true }).click()
    await expect(page.getByLabel('Due date')).toHaveValue(today)
    await page.getByLabel('Task title').fill('Due today')
    await page.getByRole('dialog').getByRole('button', { name: 'Create task', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Due today' }).getByRole('heading', { name: 'Due today', exact: true, level: 3 })).toBeVisible()
    await expect(page.getByText('Task saved.')).toBeVisible()
    await page.getByRole('button', { name: '+ Create task', exact: true }).click()
    await page.getByLabel('Task title').fill('Past due')
    await page.getByLabel('Due date').fill(yesterday)
    await page.getByRole('dialog').getByRole('button', { name: 'Create task', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Overdue' }).getByRole('heading', { name: 'Past due' })).toBeVisible()
    await expect(page.getByText('Task saved.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Unscheduled task' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Upcoming', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Upcoming', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '+ Create task', exact: true }).click()
    await expect(page.getByLabel('Due date')).toHaveValue(tomorrow)
    await page.getByLabel('Task title').fill('Future plan')
    await page.getByRole('dialog').getByRole('button', { name: 'Create task', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Tomorrow' }).getByRole('heading', { name: 'Future plan' })).toBeVisible()
    await expect(page.getByText('Task saved.')).toBeVisible()

    await page.getByRole('button', { name: 'Today', exact: true }).click()
    await page.getByRole('button', { name: 'Complete Past due' }).click()
    await expect(page.getByRole('heading', { name: 'Past due' })).toHaveCount(0)
    await expect(page.getByText('Task moved to Completed.')).toBeVisible()
    await page.getByLabel('Actions for Due today').click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Due date').fill(tomorrow)
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('heading', { name: 'Due today', level: 3 })).toHaveCount(0)
    await expect(page.getByText('Task saved.')).toBeVisible()
    await expect(page.getByText('You’re all caught up.')).toBeVisible()

    await page.getByRole('button', { name: 'Upcoming', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Due today', level: 3 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Future plan' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Upcoming', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Future plan' })).toBeVisible()
    await page.getByRole('button', { name: 'Inbox', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Inbox', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Unscheduled task' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Past due' })).toBeVisible()
    await page.setViewportSize({ width: 375, height: 812 })
    await page.getByRole('button', { name: 'Upcoming', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Future plan' })).toBeVisible()
    expect(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth)).toBe(true)
})


test('an expired browser session can sign out, reauthenticate and recover confirmed tasks', async ({ page }) => {
    const email = 'session-recovery-' + Date.now() + '@example.com'
    const password = 'Browser-test-password-123'
    await page.goto('/')
    await page.getByRole('button', { name: 'Create account' }).click()
    await page.getByLabel('Full name').fill('Session recovery test')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Account created successfully!', { exact: false })).toBeVisible()
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByLabel('Quick capture').fill('Persisted task')
    await page.getByRole('button', { name: 'Add to Inbox' }).click()
    await expect(page.getByRole('status')).toHaveText('Task added to Inbox.')

    // With the cookie missing, a real protected write returns 401.
    await page.context().clearCookies()
    await page.getByLabel('Quick capture').fill('Unsaved task')
    await page.getByRole('button', { name: 'Add to Inbox' }).click()
    await expect(page.getByRole('alert')).toContainText('Your session has ended. Sign out and sign in again.')
    await expect(page.getByRole('heading', { name: 'Unsaved task' })).toHaveCount(0)
    await expect(page.getByLabel('Quick capture')).toHaveValue('Unsaved task')

    await page.getByRole('button', { name: 'Logout' }).click()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Persisted task' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Unsaved task' })).toHaveCount(0)
})
