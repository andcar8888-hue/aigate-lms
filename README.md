# AiGate Academy LMS

Headless LMS for AiGate Academy: React frontend + Node/Express API layer, with
WordPress + Tutor LMS as the course content engine (read/written via REST API).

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
- PostgreSQL (local or hosted) for the backend database
- A WordPress Application Password for `aigateacademy.com` (Tutor LMS REST access)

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

### WordPress companion plugin

Tutor LMS Free doesn't expose course/category writes over REST, so course/category CRUD
goes through a small companion plugin — see
[`wp-plugin/aigate-course-bridge/README.md`](./wp-plugin/aigate-course-bridge/README.md)
for install steps (done by the site owner in wp-admin, not by Claude Code).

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

Hostinger shared plan with Node.js hosting (hPanel "Setup Node.js App"). CI/CD via
GitHub Actions (`.github/workflows/deploy.yml`) on push to `main` — see
[`DEPLOYMENT.md`](./DEPLOYMENT.md) for the one-time Hostinger + GitHub secrets setup
required before it can deploy.
