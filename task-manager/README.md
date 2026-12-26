# Task Manager · Developer guide

[Project overview](../README.md) · [Open the app](https://task-manager-web-psi.vercel.app/) · [Deployment](DEPLOYMENT.md)

Use **Node.js 24.x** and npm. The React client and Express API have separate lockfiles. Install dependencies in both directories. Local development uses SQLite.

## Run locally

Start both terminals at the **repository root**, one level above this guide. If you already see `src/` and `server/`, you are inside the application directory.

### 1. Start the API

In PowerShell, create a local configuration only if one does not already exist.

```powershell
cd task-manager/server
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run db:migrate:local
npm run dev
```

On macOS or Linux, replace the PowerShell conditional with `test -f .env || cp .env.example .env`. The migration command assumes a fresh or migration-managed database. A manually initialized database may need a baseline first.

Open [the API health check](http://localhost:5000/api/health). A healthy response looks like this.

```json
{"success":true,"status":"healthy"}
```

The endpoint queries the application tables. If the server starts but the check fails, confirm that the local database URLs point to the same file and the migrations finished.

### 2. Start the frontend

In the second terminal, run the following commands.

```sh
cd task-manager
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/). The [Vite proxy](vite.config.js) forwards `/api` requests to port 5000. If Vite selects another port, free port 5173 or update `CLIENT_URL` and restart the API.

### 3. Check the full flow

Register a local account, create an Inbox task, refresh and confirm it is still there. Sign out and log back in. This exercises session cookies and database writes alongside the read-only health check.

## Environment variables

Keep [server/.env.example](server/.env.example) as a template. Never commit credentials, tokens or local databases.

| Variable | Local use |
| --- | --- |
| `DATABASE_URL` | Runtime connection, defaults in the template to `file:./dev.db` |
| `LOCAL_DATABASE_URL` | SQLite file targeted by the [Prisma CLI](server/prisma7.config.ts). Keep it aligned with the runtime URL during local development. |
| `DATABASE_AUTH_TOKEN` | Leave empty for local SQLite. Hosted libSQL uses a token. |
| `PORT` | Express port, normally `5000` |
| `CLIENT_URL` | Frontend origin, normally `http://localhost:5173` |
| `ALLOWED_ORIGINS` | Optional additional origins separated by commas |
| `NODE_ENV` | Use `development` locally and `production` for secure production cookies |

## Verification

Run these checks from the application directory containing this guide after both installs. Stop the local servers first. Playwright needs ports 5000 and 5173 and starts its own servers with an isolated SQLite database.

```sh
npm run lint
npm run build
npm --prefix server run db:validate
npx playwright install chromium
npm run test:e2e
```

A GitHub Actions workflow builds the frontend, validates the Prisma schema, creates a temporary SQLite database, and exercises registration, login, session checks, project CRUD and task CRUD. CI also runs ESLint, checks dependencies for known vulnerabilities, and executes browser end-to-end tests with Playwright. Tests cover private workspace isolation, optimistic success and rollback, calendar-date boundaries, responsive layouts, daily planning, recent-task completion, and expired-session recovery. A successful CI run is required before merging deployment changes into `main`.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the Vercel frontend/API layout, hosted database requirements and pre-launch verification checklist.

The frontend and API are deployed as separate Vercel projects. The frontend's `vercel.json` rewrites `/api/*` requests to the API deployment so browser requests remain same-origin.

Local Prisma migrations do not update the hosted database. Follow the SQL steps in the deployment guide before switching the API to Turso.

## Security notes

- Passwords are hashed; plaintext passwords are never stored.
- Session tokens are random and only their SHA-256 hashes are stored in the database.
- API routes require an authenticated session and verify task/project ownership.
- Production uses secure HTTP-only cookies and non-cached API responses.
- Persistent login and registration rate limits are enforced across serverless instances.
- Secrets and local database files must remain outside version control.

<details>
<summary><strong>Feature checklist</strong></summary>

- Account registration and login with bcrypt password hashing.
- Database-backed sessions with tokens sent in HTTP-only cookies.
- Private projects and tasks scoped to the authenticated user.
- Quick capture into a private Inbox without creating a project first.
- Dashboard overview with quick completion and reopening of recent tasks.
- Today view for due and overdue tasks, and Upcoming view grouped by future due date.
- Dedicated Inbox and project-filtered task boards.
- Create, edit and delete tasks.
- Move tasks between To Do, In Progress and Completed via drag-and-drop or accessible status controls.
- Set task priority and due dates.
- Search tasks by title, description or project.
- Filter by project, task status and priority.
- Optimistic task and project changes with rollback on failed requests and draft recovery for failed task saves.
- Dashboard summary statistics.
- Create, edit, open and delete projects, with in-app confirmation for deletion (project deletion also removes its tasks).
- Responsive Frosted Light workspace and form layouts, with keyboard-accessible controls.
- Idempotent logout, including expired or missing browser sessions.

</details>
