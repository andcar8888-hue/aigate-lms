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
```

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
GitHub Actions on push to `main` — see Phase 8 in `CLAUDE.md`.
