# AiGate Academy LMS

LMS for AiGate Academy: React frontend + Node/Express API layer, with courses, categories,
and progress all stored in our own PostgreSQL database. Course videos are YouTube links pasted
in manually per course — no WordPress/Tutor LMS integration.

See [`CLAUDE.md`](./CLAUDE.md) for the full project brief, phased build plan, and
[`PROGRESS.md`](./PROGRESS.md) for current status.

## Structure

```
aigate-lms/
├── frontend/    React 18 + Vite + TypeScript + TailwindCSS
├── backend/     Node.js + Express + TypeScript API
└── assets/
    └── brand/   Logo and brand assets (see assets/brand/README.md)
```

## Requirements

- Node.js >= 20
- PostgreSQL (local or hosted) for the backend database — courses, categories, users,
  everything

## Setup

```bash
npm install

cp .env.example .env               # backend + shared secrets
cp frontend/.env.example frontend/.env

# fill in .env and frontend/.env with real values (never commit these)

createdb aigate_lms                # or point DATABASE_URL at an existing one
npm run db:migrate --workspace backend
npm run db:seed --workspace backend   # bootstraps the first admin, if ADMIN_SEED_* is set
```

Courses and categories are managed entirely from the admin dashboard (`/admin/courses`,
`/admin/categories`) — add a course, paste in its YouTube video ID, assign categories, done.

## Development

```bash
npm run dev:backend    # http://localhost:4000
npm run dev:frontend   # http://localhost:5173
```

## Linting / formatting

```bash
npm run lint
npm run format
```

## Deployment

Hostinger shared plan with Node.js hosting, deployed via hPanel's own git-based "Deploy Web
App" feature (backend and frontend as two separate apps). `.github/workflows/ci.yml` runs
lint/audit/build checks on every push and PR but doesn't deploy anything — see
[`DEPLOYMENT.md`](./DEPLOYMENT.md) for the exact hPanel setup (root directory, build/start
commands, env vars) for each app.
