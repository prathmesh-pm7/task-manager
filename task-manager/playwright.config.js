import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const db = 'file:./e2e-' + randomUUID() + '.db'
export default defineConfig({
    testDir: './tests',
    fullyParallel: false,
    workers: 1,
    use: {
        baseURL: 'http://localhost:5173',
        browserName: 'chromium',
        trace: 'retain-on-failure',
    },
    webServer: [
        {
            command: 'npm run db:migrate:local && npm start',
            cwd: './server',
            url: 'http://localhost:5000/api/health',
            env: {
                DATABASE_URL: db,
                LOCAL_DATABASE_URL: db,
                CLIENT_URL: 'http://localhost:5173',
                NODE_ENV: 'test',
                PORT: '5000',
            },
            reuseExistingServer: false,
            timeout: 60000,
        },
        {
            command: 'npm run dev -- --host localhost --strictPort',
            url: 'http://localhost:5173',
            reuseExistingServer: false,
            timeout: 60000,
        },
    ],
})
