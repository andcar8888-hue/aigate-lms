# Deploying to Hostinger

Deployment is through Hostinger hPanel's **"Deploy Web App"** feature — it connects directly to
this GitHub repo, clones the full monorepo onto the server, and runs whatever build/start
commands you configure below, on every deploy you trigger. **Claude Code has not performed a live
deployment** — there are no Hostinger credentials available to it, and creating/using them is
something only you should do. Everything below is the setup you (the owner) do directly in
hPanel; there's no GitHub secrets/variables step and no separate CI deploy job involved.

`.github/workflows/ci.yml` (renamed from `deploy.yml`) still runs on every push/PR — lint,
dependency audit, and a build of both apps — as a plain correctness check. It no longer deploys
anything. An earlier version of this project used a GitHub Actions SSH/rsync pipeline to deploy
automatically on push; that was removed once hPanel's own git-based deploy feature was chosen
instead, so the two mechanisms wouldn't coexist and drift out of sync.

## 1. Backend — hPanel "Deploy Web App"

1. Connect the app to this GitHub repo, branch `main`.
2. **Root directory**: `backend`
   `backend/package.json` is self-contained for this — plain semver dependency ranges (no
   workspace-protocol references), its own `tsconfig.json` and `eslint.config.js` with nothing
   that reaches outside the folder. Pointing the clone-and-build at `backend/` works standalone,
   without the rest of the monorepo needing to be involved in the build.
3. **Build command**: `npm run build` (Hostinger's field here is a dropdown — `None` or
   `npm run build`, no custom string — so there's no way to chain a separate install step through
   this field; Hostinger runs its own `npm install` implicitly before the selected build command,
   using whichever directory `Root directory` points at as cwd). This runs `backend/package.json`'s
   own `"build"` script, which type-checks with `tsc --noEmit` and then bundles with esbuild (see
   below) into `backend/dist/`.

   **That implicit install step omits devDependencies** (`typescript`/`esbuild` among them) by
   default, because it runs with `NODE_ENV=production` set — npm's own default behavior, nothing
   this repo configured — which broke the build with `tsc: command not found`. Fixed by the
   root-level `.npmrc` (`include=dev`) described below, not by anything in this Build command
   field.
4. **Start command**: `npm start`
   Runs `backend/package.json`'s `"start": "node dist/server.cjs"`.
5. **Entry file** (if hPanel has this as a separate field from Start command): `dist/server.cjs`
   — **`.cjs`, not `.js`**. This changed from an earlier `dist/server.js` once bundling was added
   (see below for why) — if this field still says `dist/server.js` anywhere, update it, or the
   app won't start.
6. Node.js version: **20** (matches `engines.node` in `backend/package.json`).
7. Application URL: whichever (sub)domain you want the API on, e.g. `api.aigateacademy.com`.
8. Environment variables — set these directly in hPanel's env var UI for this app (not a
   committed `.env` file): every variable from `.env.example` at the repo root —
   `NODE_ENV=production`, `PORT` (hPanel usually sets this for you), `CORS_ORIGIN` (your
   frontend's URL), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_VIDEO_SECRET` (three
   different random strings — `openssl rand -base64 48` each), `DATABASE_URL` (the Neon direct
   connection string — see the Database section below), `RECAPTCHA_SECRET_KEY`,
   `WHATSAPP_NUMBER`.

**Why the build produces a self-contained bundle (`ERR_MODULE_NOT_FOUND: express`) instead of
plain compiled JS**: a plain `tsc` compile produces JS that still `import`s `express`/`pg`/etc.
from `node_modules` at runtime. Hostinger's actual runtime for this app only receives the
configured **Output directory** (`dist/`) — it does not carry `node_modules/` along with it — so
the very first request that touched an imported package crashed the process immediately
(`Cannot find package 'express'`), and it kept crashing in a restart loop. The fix: bundle with
esbuild (`backend/package.json`'s `"bundle"` script, run as the second half of `"build"`) so
`dist/server.cjs` has every dependency inlined and needs nothing from `node_modules` at runtime.
Checked first whether that's even safe: none of backend's 12 real dependencies
(`axios`/`bcryptjs`/`cookie-parser`/`cors`/`dotenv`/`express`/`express-rate-limit`/`helmet`/
`jsonwebtoken`/`multer`/`pg`/`zod`) have native/binary bindings — confirmed by finding every
`.node` binary file under `node_modules` and checking none belong to any of them (`bcryptjs` was
specifically chosen over `bcrypt` earlier in this project for exactly this reason; `pg`'s
optional native addon, `pg-native`, is a separate package this code never installs or requires).
So everything could be bundled in, nothing needed to stay external.

**Two real bundling failures found by actually running the output, not just by building it
successfully** — `tsc`/esbuild exiting 0 does not mean the bundle works:
1. First attempt used `--format=esm` (matching the source's ES module syntax). Running the
   result crashed immediately: `Error: Dynamic require of "tty" is not supported` — a
   transitive dependency (`debug`, pulled in via Express/body-parser) does a dynamic
   `require()` that esbuild's CJS→ESM interop shim can't support. This is a known class of
   esbuild + Express issue, not specific to this codebase. Fixed by bundling to **CommonJS**
   instead (`--format=cjs`) and naming the output `.cjs` (Node always treats `.cjs` as
   CommonJS regardless of `backend/package.json`'s `"type": "module"`, so the source can stay
   ES modules — this only changes the compiled *output* format, not how the code is written or
   how local dev/`tsx` runs it) — native `require()` handles dynamic requires fine, no interop
   shim needed.
2. Switching to CJS format broke something else: esbuild warned `"import.meta" is not available
   with the "cjs" output format and will be empty` for three files that compute their own
   directory path via `fileURLToPath(import.meta.url)` — `config/env.ts` (`.env` location),
   `db/migrate.ts` (migrations directory), and **`middleware/upload.ts`** (the lesson
   image/PDF upload storage path — a real runtime bug, not just a dev convenience, since these
   directory constants are computed at module-load time and would have thrown immediately).
   Fixed with an esbuild `--define`/`--banner` pair that replaces every `import.meta.url`
   reference with a CJS-native equivalent computed from that same file's own `__filename`
   (`require('url').pathToFileURL(__filename).href`) — each of the three bundled output files
   (`server.cjs`, `db/migrate.cjs`, `db/seed.cjs`) gets its own correct value this way, matching
   its own real location.

**Verified for real, not just by re-running the build** — copied `dist/`'s contents into a
completely isolated directory with no `node_modules` anywhere in its parent chain (the same shape
Hostinger's actual runtime has) and ran `node server.cjs` with real production-style env vars: it
started, and actually served working requests against the real Neon database — `/api/health`,
`/api/courses` (real data back), a login attempt (failed only on a deliberately-omitted
`RECAPTCHA_SECRET_KEY` in the test env, not a bundling issue), and a JWT-protected route with a
garbage token (correct 401, proving `jsonwebtoken`'s bundled verify path works). Separately
verified `db/migrate.cjs` and `db/seed.cjs` the same way, in the layout that actually applies to
them (SSH access lands you in the full git clone, `backend/` as cwd, `migrations/` sitting next
to `dist/` — a different shape than the app-runner's dist-only isolation, and both matter):
`migrate.cjs` read and correctly skip-applied all 14 real migrations against Neon, `seed.cjs` ran
its skip-if-already-seeded path cleanly. `esbuild` itself is now a proper `backend` devDependency
(it was only ever present transitively before — via Vite — which is too fragile to depend on for
a build step this critical).

**Why the root `.npmrc` (`include=dev`) fixes the build, and why it has to be at the repo root**:
Hostinger's install step runs with `NODE_ENV=production`, so devDependencies get skipped by
default — `typescript`/`tsx` included, breaking both `tsc` (backend build) and, for the same
reason, the frontend's Vite build. The fix (`include=dev` in an `.npmrc`) forces devDependencies
to install regardless. The first attempt at this put the file at `backend/.npmrc` — **that
doesn't work**, confirmed by actually testing it: npm workspaces silently ignores a workspace
member's own `.npmrc` (`npm warn config ignoring workspace config at .../backend/.npmrc`), even
when npm is invoked with that member's folder as cwd (exactly what happens here, since `Root
directory` is `backend` and the full monorepo — including the root `package.json`'s `workspaces`
field — is present on disk from the git clone). Only a **root-level** `.npmrc` is honored for the
whole workspace tree, member installs included; `tsc`/other devDependency binaries end up hoisted
into the root `node_modules/.bin`, and npm's script runner (`npm run build` from within
`backend/`) already looks there — confirmed by running `NODE_ENV=production npm install && npm
run build` for real from `backend/` after moving the `.npmrc` to the repo root, and separately
confirming local dev (`npm install` from the repo root, no `NODE_ENV` override) installs the
exact same set of packages as before — this doesn't change dev at all, since dev never sets
`NODE_ENV=production` in the first place.

**Running migrations**: because this build command only builds and starts the app, it doesn't run
`db:migrate` anywhere in the deploy itself. After the first deploy (and after any deploy that
adds a new migration file), SSH into the app directory and run:
```
npm run db:migrate:prod
```
(`db:migrate:prod` = `node dist/db/migrate.cjs`, the bundled equivalent of the `tsx`-based
`db:migrate` used in local dev — fully self-contained, same as `dist/server.cjs`, so it doesn't
depend on `node_modules`/devDependencies being present at SSH time either.) If hPanel's Deploy Web
App offers a **post-deploy command hook**, put this there instead of running it by hand after
every deploy — check for that field; it wasn't confirmed to exist or not as of this writing.

**⚠️ Uploaded files (lesson images & PDFs) — verify this before relying on it**: these are saved
to disk under `<app root>/uploads/` (`images/`/`pdfs/` subfolders, see
`backend/src/middleware/upload.ts`) and are **not** part of the git repo. This is a git-clone-based
deploy, not an rsync of a build artifact — if hPanel's Deploy Web App does a **fresh clone into a
new directory on every deploy** (common for this style of PaaS tool, sometimes with an
old/new-directory swap), any files that only ever existed on disk — `uploads/`, most importantly —
would **not carry over** to the new deploy, silently wiping every student-uploaded lesson image
and PDF on your next push to `main`. If instead it does an in-place `git pull` in the same working
directory each time, untracked files like `uploads/` are left alone and this isn't a problem.
**Confirm which behavior hPanel actually has** (Hostinger's own docs/support, or a harmless test:
deploy once, SSH in and create a test file under `uploads/`, deploy again, check if it survived)
before treating local disk as durable storage for real student uploads. If it turns out fresh
clones wipe it, the fix is migrating to S3-compatible object storage for `uploads/` rather than
local disk — worth doing sooner rather than later in that case, not a someday concern.

## 2. Frontend — deploy separately

The backend does not serve the frontend's static files — the only static-file serving in
`backend/src/app.ts` is `/uploads` (lesson images/PDFs), nothing else. Deploy them as two
independent things on Hostinger:

- **Option A**: a second hPanel "Deploy Web App" entry pointed at this same repo, **Root
  directory**: `frontend`, **Build command**: `npm run build`, output directory `frontend/dist`
  served as a static site — if hPanel's UI supports a static-output mode for a non-Node app. The
  root `.npmrc` (see the backend section above) covers this build's devDependencies too — Vite
  and the TypeScript toolchain frontend needs to build are devDependencies as well, same
  `NODE_ENV=production`-omits-them issue would otherwise apply here.
- **Option B**: Hostinger's plain static hosting (`public_html`, or a subdomain's document root)
  — build `frontend/dist` yourself (or via `ci.yml`'s existing build-and-test job as a manual
  artifact download) and upload its contents there.

Either way, the frontend needs these **build-time** environment variables set wherever it's
actually built (Vite bakes them into the bundle at build time, not runtime — setting them only as
a runtime env var on the server does nothing):

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://palevioletred-chinchilla-612281.hostingersite.com/api` — the live backend, confirmed working (`/api/courses` returns real data). **Include the `/api`** — `apiClient.ts` appends nothing further, and its own fallback (`http://localhost:4000/api`, used only if this var is unset) has the same suffix, so the deployed value needs it too. |
| `VITE_RECAPTCHA_SITE_KEY` | Your reCAPTCHA v3 **site** key (the public one, safe to ship in a frontend bundle — pairs with the backend's already-configured `RECAPTCHA_SECRET_KEY`, which stays private). Leaving this unset degrades to a dev placeholder token, same as the backend's dev bypass — fine for testing, not for real launch. |
| `VITE_WHATSAPP_NUMBER` | `94711019770` — same value as the backend's `WHATSAPP_NUMBER`. |

Nothing else to configure — the build already includes `.htaccess` (SPA routing fallback + static
asset caching) and `robots.txt`/`sitemap.xml`.

## 3. Database — **decided: external managed Postgres, not MySQL**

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
   `DATABASE_URL` (hPanel's backend app env vars for production, `.env` for local testing against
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
the local dev Postgres setup, which has no TLS listener and would reject a forced SSL handshake),
anything else forces `ssl: { rejectUnauthorized: true }` (full certificate validation against
Node's trusted CA store — both Neon and Supabase use publicly-trusted certs, so this doesn't need
a custom CA bundle). This means the app enforces a verified TLS connection to any remote host even
if a pasted connection string is ever missing `sslmode=require`, rather than silently connecting
in plaintext.

## 4. First deploy

Once the backend app (section 1) and frontend (section 2) are both configured in hPanel, and
`DATABASE_URL` points at a migrated Neon database (section 3): trigger the deploy from hPanel for
each app. After the backend's first deploy, SSH in and run `npm run db:migrate:prod` if you
haven't already run migrations against this exact database. Hit `BACKEND_URL/api/health` to
confirm the backend is up.

## What Claude Code did vs. what's left to you

Done: the `.htaccess`, `ci.yml`'s build/lint/audit checks, this guide, and everything else in the
codebase, including the `db:migrate:prod`/`db:seed:prod` scripts this deploy method relies on.
Not done, and not something Claude Code can do without your credentials: creating the two hPanel
Deploy Web App entries, setting their environment variables, provisioning the Neon database, and
confirming hPanel's redeploy behavior around `uploads/` persistence (see the warning in section 1).
Once those exist, deploying is a matter of triggering a redeploy in hPanel — there's no GitHub
Actions step involved in actually shipping code to the server anymore.
