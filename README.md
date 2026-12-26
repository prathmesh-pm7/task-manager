# Task Manager

[Open Task Manager](https://task-manager-web-psi.vercel.app/) · [Run locally](task-manager/README.md#run-locally) · [Deployment guide](task-manager/DEPLOYMENT.md)

Capture a task before you know where it belongs. Start in **Inbox**, give it a due date, then move it through a project board as work progresses.

[![Task Manager workspace preview](https://raw.githubusercontent.com/prathmesh-pm7/About-me/main/about-me/images/task-manager-preview.jpg)](https://task-manager-web-psi.vercel.app/)

## Try a complete workflow

1. Create an account and add “Prepare a project demo” to **Inbox**.
2. Set the due date to today. Open **Today** to see it alongside overdue work.
3. Assign it to a project. Drag it to **In Progress** or use the status control.
4. Mark it complete, refresh the page and check that the change persisted.

For longer plans, **Upcoming** groups tasks by future date. Search by title, description or project, then narrow results by status or priority.

## How a task moves through the app

| Layer | Responsibility |
| --- | --- |
| [React and Vite](task-manager/src/) | Update the board immediately, roll back failed requests and recover drafts after failed saves |
| [Express API](task-manager/server/) | Check the session and verify ownership before changing a task or project |
| [Prisma](task-manager/server/prisma/) | Store users, sessions, projects and tasks in local SQLite or hosted libSQL |

**Deleting a project also removes its tasks.** Use a sample project when testing that flow.

## Developer guide

The application lives inside [task-manager/](task-manager/). Start with the [two-terminal setup](task-manager/README.md#run-locally) for Node.js 24. Local development uses SQLite and needs no hosted database account.

[Configuration](task-manager/README.md#environment-variables) · [Verification](task-manager/README.md#verification) · [Security notes](task-manager/README.md#security-notes)
