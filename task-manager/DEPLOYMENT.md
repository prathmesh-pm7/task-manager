# Deployment guide

The project is deployed as two Vercel projects backed by one hosted Turso/libSQL database. This keeps the existing React/Vite frontend and Express API while allowing browser requests and session cookies to stay on the frontend's origin.

## 1. Create the production database

Create a Turso database and generate an authentication token using the Turso dashboard or CLI.

You need:
- Database URL, in the form `libsql://your-database-your-org.turso.io`
- Database auth token

The API uses these values at runtime as `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

### Apply the existing schema to Turso

Prisma's migration workflow targets local SQLite. It does not apply migration files directly to a remote Turso/libSQL database. Use the Turso CLI to apply the committed SQL migration files, in chronological order:

```bash
cd task-manager/server
turso db shell YOUR_DATABASE_NAME < prisma/migrations/20261209090257_init/migration.sql
turso db shell YOUR_DATABASE_NAME < prisma/migrations/20261209092341_add_sessions/migration.sql
turso db shell YOUR_DATABASE_NAME < prisma/migrations/20261226000000_auth_rate_limit/migration.sql
```

Replace `YOUR_DATABASE_NAME` with the database name you created. Run this only once on a new, empty database. Do not run the initial migrations against a database that already contains the tables.

For future schema changes:
1. Update the Prisma schema.
2. Generate a migration against local SQLite with `npx prisma migrate dev --name your_migration_name --config prisma7.config.ts`.
3. Review the generated SQL.
4. Apply the new SQL file to Turso with `turso db shell`.

The Prisma CLI config uses `LOCAL_DATABASE_URL` (default `file:./dev.db`). The application runtime uses `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

## 2. Deploy the Express API

Create a Vercel project connected to this repository.

Project settings:
- Root Directory: `task-manager/server`
- Framework Preset: Express (or let Vercel detect Express)
- Install Command: `npm install`
- The API entry point is `index.js`; Vercel supports Express applications that call `app.listen()`.

Set these environment variables as server-only secrets/config in the API project. Use separate databases for Preview and Production; set `ALLOWED_ORIGINS` to the exact approved preview frontend origin if testing a preview.
- `NODE_ENV=production`
- `DATABASE_URL=libsql://...`
- `DATABASE_AUTH_TOKEN=...`
- `CLIENT_URL=https://YOUR-FRONTEND.vercel.app`

Deploy the API. Verify that `https://YOUR-API.vercel.app/api/health` returns JSON with `"status":"healthy"`. This checks that the database and all required tables are accessible; a missing schema returns HTTP 503.

## 3. Deploy the React frontend

Create a second Vercel project from the same repository.

Project settings:
- Root Directory: `task-manager`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

In `vercel.json`, replace `YOUR-API-PROJECT.vercel.app` with the API deployment hostname. The rewrite proxies `/api/*` requests to the API while keeping the browser URL on the frontend domain. This allows the session cookie to remain first-party and use `SameSite=Lax`.

Redeploy the frontend after changing the rewrite destination.

## 4. Production verification

Test the deployed application from a clean browser session:

- Register a new account.
- Log in and confirm the dashboard loads.
- Refresh the page and confirm the session remains active.
- Create, edit and delete a project.
- Create, edit, move and delete tasks; verify quick capture and the built-in Inbox.
- Test project, status and priority filters, text search, Today and Upcoming.
- Confirm a failed save restores the prior task state and allows recovery.
- Log out and confirm protected API requests return HTTP 401; signing out again or after a session expires should still clear the browser cookie.
- Sign in again and confirm the project/task data persists.
- Check Vercel function logs if any API request fails.

## Security and data handling

- Never commit real `.env` files, database tokens or credentials.
- Do not use `file:./dev.db` as the production database URL; Vercel function filesystems are not durable storage.
- Keep `CLIENT_URL` set to the exact frontend origin.
- Keep the local SQLite database for development only.
- Do not expose the Turso auth token in frontend environment variables.
