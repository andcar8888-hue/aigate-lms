# Deploying to Hostinger

This describes the one-time setup needed before `.github/workflows/deploy.yml` can deploy
automatically on push to `main`. **Claude Code has not performed a live deployment** — there
are no Hostinger credentials available to it, and creating/using them is something only you
should do. Everything below is the setup you (the owner) need to do once; after that, pushing
to `main` deploys automatically.

The workflow's `build-and-test` job (lint, dependency audit, both builds) runs on every push
and pull request regardless of whether deploy is configured, so it's safe to keep pushing
before you've done any of this — the `deploy` job just skips itself until the secrets below
exist.

## 1. Hostinger hPanel setup

You confirmed (per `PROGRESS.md` open question #1) a shared hosting plan with the Node.js
hosting feature.

### Backend (Node.js App)

1. hPanel → **Advanced → Setup Node.js App** → Create Application.
2. Node.js version: **20** (matches `engines.node` in `backend/package.json`).
3. Application root: pick a path outside `public_html`, e.g. `aigate-backend` (this becomes
   `BACKEND_APP_PATH` below — hPanel shows the full path, something like
   `/home/<user>/aigate-backend`).
4. Application startup file: `dist/server.js`.
5. Application URL: whichever (sub)domain you want the API on, e.g. `api.aigateacademy.com`.
6. In the same Node.js App screen, add **environment variables** — this is the recommended
   place for secrets in production (not a `.env` file). Add every variable from
   `.env.example` at the repo root: `NODE_ENV=production`, `PORT` (hPanel usually sets this
   for you), `CORS_ORIGIN` (your frontend's URL), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`,
   `JWT_VIDEO_SECRET` (three different random strings — `openssl rand -base64 48` each),
   `DATABASE_URL` (see step 2 below), `RECAPTCHA_SECRET_KEY`, `WHATSAPP_NUMBER`.
7. Enable **SSH access** for the account if not already on (Premium/Business plans include
   this — check hPanel → Advanced → SSH Access). Generate a dedicated deploy keypair
   (`ssh-keygen -t ed25519 -C "github-actions-deploy"`) and add the **public** key via
   hPanel's SSH key manager. Keep the private key for GitHub secrets (step 3).

### Uploaded files (lesson images & PDFs)

Lesson featured images and PDF attachments are saved to disk under
`BACKEND_APP_PATH/uploads/` (`images/` and `pdfs/` subfolders) — see
`backend/src/middleware/upload.ts`. This directory is **not** part of the git repo or the
build artifact, and the deploy workflow's rsync step excludes it (`--exclude=uploads`) so
redeploys never wipe it. Two things follow from that:

1. The first time you set up the Node.js App, nothing needs to be created manually — the
   backend creates `uploads/images` and `uploads/pdfs` itself on startup if they don't exist.
2. This storage is **local to the one server** the app runs on. If you ever move to multiple
   app instances/servers behind a load balancer, or redeploy to a fresh server, these files do
   not follow automatically — back up `BACKEND_APP_PATH/uploads/` yourself, or migrate to
   object storage (S3-compatible) at that point.

### Database

Hostinger's Node.js hosting doesn't include managed PostgreSQL — use Hostinger's own
PostgreSQL/MySQL database feature if available on your plan, or an external managed Postgres
(Neon, Supabase, Railway, etc. all have free/cheap tiers and work fine over the internet).
Whichever you pick, put its connection string in `DATABASE_URL`.

### Frontend (static site)

1. Decide where the built frontend lives — the main domain's `public_html`, or a subdomain
   (e.g. `app.aigateacademy.com`) with its own document root. Note the **full server path**
   to that document root (this becomes `FRONTEND_DOC_ROOT` below).
2. Nothing else to configure here — the build already includes `.htaccess` (SPA routing
   fallback + static asset caching) and `robots.txt`/`sitemap.xml`.

## 2. GitHub repository secrets

Repo → **Settings → Secrets and variables → Actions → Secrets** → New repository secret:

| Secret | Value |
|---|---|
| `HOSTINGER_SSH_HOST` | Your Hostinger server hostname (hPanel → SSH Access) |
| `HOSTINGER_SSH_PORT` | Usually `65002` on Hostinger shared hosting — confirm in hPanel |
| `HOSTINGER_SSH_USER` | Your Hostinger SSH username |
| `HOSTINGER_SSH_KEY` | The **private** key from step 1.7 above (paste the whole file) |

## 3. GitHub repository variables

Same screen, **Variables** tab instead of **Secrets** (these aren't sensitive, just config):

| Variable | Value |
|---|---|
| `BACKEND_APP_PATH` | Full path from hPanel step 1.3, e.g. `/home/u123456/aigate-backend` |
| `FRONTEND_DOC_ROOT` | Full path from the frontend step above |
| `BACKEND_HEALTH_URL` | e.g. `https://api.aigateacademy.com/api/health` — enables the post-deploy smoke test; leave unset to skip it |
| `VITE_API_BASE_URL` | e.g. `https://api.aigateacademy.com/api` — baked into the frontend build |
| `VITE_RECAPTCHA_SITE_KEY` | Your reCAPTCHA v3 site key |
| `VITE_WHATSAPP_NUMBER` | Same value as the backend's `WHATSAPP_NUMBER` |

## 4. First deploy

Once steps 1–3 are done, either push to `main` or run the workflow manually (Actions tab →
"Build, test, and deploy" → Run workflow). It will:

1. Install, lint, audit dependencies, and build both apps (this part already runs on every
   push regardless).
2. rsync the frontend build to `FRONTEND_DOC_ROOT` and the backend build to
   `BACKEND_APP_PATH`.
3. SSH in, run `npm ci --omit=dev`, run `npm run db:migrate`, and touch `tmp/restart.txt`
   (the standard cPanel/Passenger convention for picking up a new Node app version).
4. If `BACKEND_HEALTH_URL` is set, curl it and fail the deploy if it doesn't return 200.

If something goes wrong, the Actions tab shows exactly which step failed and why — this is
ordinary CI output, not something that needs Claude Code's help to read.

## What Claude Code did vs. what's left to you

Done: the workflow file, the `.htaccess`, this guide, and everything else in the codebase.
Not done, and not something Claude Code can do without your credentials: creating the
Hostinger Node.js App, generating/uploading the SSH key, provisioning a database, and adding
the GitHub secrets/variables above. Once those exist, deploys are fully automatic from then on.
