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

### Database — **decided: external managed Postgres, not MySQL**

Hostinger's shared Node.js hosting plans only expose MySQL/MariaDB via hPanel → Databases, not
managed PostgreSQL (confirmed against this account's hPanel; Postgres is only offered on
Hostinger's VPS tier, not shared hosting). Two options were considered — switch the backend to
MySQL, or keep Postgres and host it externally. **Decision: keep Postgres, host it externally**
on a free managed provider (Neon or Supabase). Reasoning: this codebase has no ORM — every
repository (`backend/src/services/*.repository.ts`) is raw `pg` SQL that leans on
Postgres-specific features throughout (`UUID PRIMARY KEY DEFAULT gen_random_uuid()` in all 14
migrations, `RETURNING` in every repository, `ON CONFLICT ... DO UPDATE` for upserts, a `CHECK`
constraint on `lessons`, `$1`/`$2` positional placeholders). None of that has a MySQL equivalent
without a manual rewrite of the schema and every query — meaningfully riskier, this close to
launch, than pointing `DATABASE_URL` at an external host. Hostinger only ever runs the Node app;
it was never going to run the database itself either way once this decision was made.

**Setting up a free Neon Postgres project** (Supabase steps are equivalent — see below):

1. Sign up at [neon.tech](https://neon.tech), create a new project. Pick a region close to
   wherever the Hostinger app is hosted, to minimize the extra network hop's latency.
2. Neon's dashboard gives you a connection string that already looks like:
   `postgresql://<user>:<password>@<host>.neon.tech/<dbname>?sslmode=require` — use the **direct**
   one (no `-pooler` in the hostname — see the pooled vs. direct note below for why) as
   `DATABASE_URL` (hPanel Node.js App env vars for production, `.env` for local testing against
   it). The `?sslmode=require` is already included by Neon; don't strip it.
3. Run migrations against it once: `DATABASE_URL='<neon-connection-string>' npm run db:migrate --workspace backend`.
4. If you want an initial admin seeded on the remote DB too:
   `DATABASE_URL='<neon-connection-string>' ADMIN_SEED_EMAIL=... ADMIN_SEED_PASSWORD=... npm run db:seed --workspace backend`.

**Supabase instead**: Project Settings → Database → Connection string → URI. Supabase's URI also
includes `sslmode=require` by default. Same `db:migrate`/`db:seed` steps as above; the
pooled-vs-direct recommendation right below applies the same way to Supabase's pgBouncer/pooler
endpoint.

**Pooled vs. direct connection string — use direct, including in production**: Neon (and
Supabase) both give you two connection strings — a direct one straight to Postgres, and a pooled
one that routes through PgBouncer (hostname contains `-pooler`). Neon's own docs recommend the
pooled endpoint for serverless/edge functions that open a fresh connection per invocation, since
PgBouncer keeps those from exhausting Postgres's connection limit under bursty concurrency. **This
backend isn't that shape of workload**: `backend/src/db/pool.ts` opens one `pg.Pool` (default max
10 connections, never overridden) when the Node process starts, and that same small, long-lived
pool is reused for the life of the process — it looks nothing like a swarm of short-lived
serverless invocations. Hostinger's Node.js hosting runs a single persistent process too, not an
autoscaling function fleet, so there's no risk of this app exhausting Neon's direct connection
cap the way the pooled endpoint is designed to protect against.

This was confirmed as more than theoretical during the migration to Neon: the pooled connection
string threw `relation does not exist` errors immediately after running migrations against it,
while the direct connection string queried the newly-migrated schema correctly right away — a
known class of PgBouncer/pooler quirk (transaction-mode pooling and schema-catalog visibility
don't always line up cleanly right after DDL). Layering an app-level pool (`pg.Pool`) on top of a
pooler-level pool (PgBouncer) is redundant for a workload like this one, and this incident is a
concrete example of the kind of inconsistency that redundancy can introduce. **Use the direct
(non-`-pooler`) connection string for `DATABASE_URL` in production, not just for one-off
migration/seed runs.** Revisit this only if the deployment shape changes — e.g. splitting the
backend into serverless functions, or running many horizontally-scaled Node instances each with
their own `pg.Pool`, where the combined connection count could actually approach Neon's direct
connection limit.

**SSL is enforced in code, not just relied on from the URL string**: `backend/src/db/pool.ts`
checks the hostname in `DATABASE_URL` — `localhost`/`127.0.0.1` connects without SSL (matches
the local dev Postgres setup below, which has no TLS listener and would reject a forced SSL
handshake), anything else forces `ssl: { rejectUnauthorized: true }` (full certificate
validation against Node's trusted CA store — both Neon and Supabase use publicly-trusted certs,
so this doesn't need a custom CA bundle). This means the app enforces a verified TLS connection
to any remote host even if a pasted connection string is ever missing `sslmode=require`, rather
than silently connecting in plaintext.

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
