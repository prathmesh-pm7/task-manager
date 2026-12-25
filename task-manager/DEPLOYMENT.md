# Deployment guide

This repository keeps the React/Vite client and Express API in separate folders under `task-manager/`.

## Deployment layout

Deploy two Vercel projects from this repository:

1. **Frontend**
   - Root Directory: `task-manager`
   - Framework: Vite
   - Build command: `npm run build`
   - Output directory: `dist`
   - The frontend uses relative `/api` requests.
2. **API**
   - Root Directory: `task-manager/server`
   - Framework: Express
   - Install command: `npm install`
   - Start command: `npm start`

After deploying the API, replace `YOUR-API-PROJECT.vercel.app` in `vercel.json` with the API deployment hostname. The frontend rewrite proxies `/api/*` requests through the frontend's own origin. This keeps browser cookies first-party while the API runs as a separate Vercel project.

## API environment variables

Set these in the API Vercel project's Production and Preview environments as appropriate:

- `NODE_ENV=production`
- `DATABASE_URL`: the Turso/libSQL database URL, for example `libsql://your-database-your-org.turso.io`
- `DATABASE_AUTH_TOKEN`: the Turso database auth token
- `CLIENT_URL`: the frontend origin (for example `https://your-frontend.vercel.app`)

Never commit real credentials.

## Database

Production must use a persistent hosted libSQL database. Do not use `file:./dev.db` in Vercel: the function filesystem is not durable storage.

Before using a fresh production database, apply the Prisma migrations from the API directory with the appropriate production database URL and token. Keep the local SQLite database for local development only.

## Verification before production

- Register a new account.
- Log in and refresh the page; the session should remain active.
- Create a project and tasks.
- Update and delete a task.
- Log out and confirm protected API requests return 401.
- Verify data remains after a new deployment.
- Check Vercel function logs for database or runtime errors.
