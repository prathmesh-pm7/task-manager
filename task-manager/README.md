# Task Manager

A full-stack personal productivity application built with React, Express, Prisma and SQLite/libSQL. Capture tasks quickly, plan today and upcoming work, organize projects, and manage progress in a responsive workspace.

## Live demo

[Open Task Manager](https://task-manager-web-psi.vercel.app/)

## Features

- Account registration and login with bcrypt password hashing.
- Database-backed sessions stored as HTTP-only cookies.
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

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite |
| Backend | Node.js, Express 5 |
| Database | SQLite locally; libSQL/Turso for hosted deployment |
| ORM | Prisma 7 with libSQL driver adapter |
| Authentication | bcrypt, opaque sessions, HTTP-only cookies |

## Repository layout

```text
task-manager/              # Project directory
├── src/                   # React application
├── public/                # Static assets
├── server/                # Express API
│   ├── lib/
│   ├── middleware/
│   ├── prisma/
│   ├── routes/
│   ├── index.js
│   └── package.json
├── package.json
└── vercel.json
```

## Run locally

Requirements: Node.js 24 and npm.

### 1. Start the API

Open a terminal at the repository root. Use PowerShell on Windows:

```powershell
cd task-manager/server
Copy-Item .env.example .env
npm ci
npm run db:migrate:local
npm run dev
```

On macOS or Linux, substitute `cp .env.example .env` for the PowerShell copy command. Use the migration command on a fresh local database; an existing database initialized manually may require a separate migration baseline.

The local environment file uses SQLite at `file:./dev.db`. Keep this file local; it is excluded from Git.

### 2. Start the frontend

Open a second terminal:

```bash
cd task-manager
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173). Vite proxies `/api` requests to the local Express API on port 5000.

## Environment variables

API variables are documented in [server/.env.example](server/.env.example).

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Local SQLite URL or hosted libSQL URL |
| `DATABASE_AUTH_TOKEN` | Hosted database token; leave empty for local SQLite |
| `CLIENT_URL` | Browser origin allowed by the API |
| `ALLOWED_ORIGINS` | Optional comma-separated additional origins |
| `NODE_ENV` | Set to `production` for secure production cookies |

Never commit real environment files, database credentials or tokens.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the Vercel frontend/API layout, hosted database requirements and pre-launch verification checklist.

The frontend and API are deployed as separate Vercel projects. The frontend's `vercel.json` rewrites `/api/*` requests to the API deployment so browser requests remain same-origin.

## Verification

A GitHub Actions workflow builds the frontend, validates the Prisma schema, creates a temporary SQLite database, and exercises registration, login, session checks, project CRUD and task CRUD. CI also runs ESLint, checks dependencies for known vulnerabilities, and executes browser end-to-end tests with Playwright. Tests cover private workspace isolation, optimistic success and rollback, calendar-date boundaries, responsive layouts, daily planning, recent-task completion, and expired-session recovery. A successful CI run is required before merging deployment changes into `main`.

To run the browser test locally after installing dependencies in both app directories, stop existing development servers, then run `npx playwright install chromium` followed by `npm run test:e2e` from `task-manager/`. The test creates an isolated, ignored SQLite database.

## Security notes

- Passwords are hashed; plaintext passwords are never stored.
- Session tokens are random and only their SHA-256 hashes are stored in the database.
- API routes require an authenticated session and verify task/project ownership.
- Production uses secure HTTP-only cookies and non-cached API responses.
- Persistent login and registration rate limits are enforced across serverless instances.
- Secrets and local database files must remain outside version control.
