# Task Manager

A full-stack task management application built with React, Express, Prisma and SQLite/libSQL. Organize work into projects, manage tasks on a Kanban board, and keep track of progress from a responsive dashboard.

## View

https://task-manager-web-psi.vercel.app/?utm_source=chatgpt.com

## Features

- Account registration and login with bcrypt password hashing.
- Database-backed sessions stored as HTTP-only cookies.
- Private projects and tasks scoped to the authenticated user.
- Quick capture into a private Inbox without creating a project first.
- Distinct dashboard overview and project-filtered task boards.
- Create, edit and delete tasks.
- Move tasks between To Do, In Progress and Completed via drag-and-drop or accessible status controls.
- Set task priority and due dates.
- Search tasks by title, description or project.
- Filter by task status and priority.
- Dashboard summary statistics.
- Create, edit, open and delete projects, with in-app confirmation for deletion (project deletion also removes its tasks).
- Responsive dashboard and form layouts.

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

Open a terminal:

```bash
cd task-manager/server
Copy-Item .env.example .env
npm ci
npm run db:push:local
npm run dev
```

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

A GitHub Actions workflow builds the frontend, validates the Prisma schema, creates a temporary SQLite database, and exercises registration, login, session checks, project CRUD and task CRUD. CI also runs ESLint, checks dependencies for known vulnerabilities, and executes browser end-to-end tests with Playwright. A successful CI run is required before merging deployment changes into `main`.

To run the browser test locally after installing dependencies in both app directories, stop existing development servers, then run `npx playwright install chromium` followed by `npm run test:e2e` from `task-manager/`. The test creates an isolated, ignored SQLite database.

## Security notes

- Passwords are hashed; plaintext passwords are never stored.
- Session tokens are random and only their SHA-256 hashes are stored in the database.
- API routes require an authenticated session and verify task/project ownership.
- Production uses secure HTTP-only cookies and non-cached API responses.
- Persistent login and registration rate limits are enforced across serverless instances.
- Secrets and local database files must remain outside version control.
