# Build Progress

Tracks phase-by-phase progress per `CLAUDE.md` section 8. Updated after each completed phase.

**All 8 phases are built and committed.** The codebase is feature-complete against the brief.
What's left is entirely on the owner's side — see "Owner action items" below — not further
building: installing the WordPress companion plugin on the live site, providing the logo/brand
colors, confirming the Master Prompt Collection's real shape, and doing the one-time Hostinger
+ GitHub secrets setup in `DEPLOYMENT.md` before the CI/CD pipeline can actually deploy.

## Open questions — status

1. **Hostinger plan type** — Shared hosting plan with the Node.js hosting feature (hPanel
   "Setup Node.js App"). Deployment (Phase 8) targets this, not a VPS.
2. **Tutor LMS version** — Free tier. Native REST API is limited, so Phase 2 will need a
   small companion WordPress plugin to expose full course/category CRUD endpoints,
   authenticated via WP Application Passwords.
3. **"Master Prompt Collection"** — Not yet decided by owner. Building as its own
   placeholder content model (title, description, list of items) for now; will revisit
   before Phase 5 admin UI is finalized.
4. **Logo / brand colors** — Not yet added. `/assets/brand/` is scaffolded and ready to
   receive the logo file. Tailwind is using a placeholder blue palette
   (`frontend/tailwind.config.js` → `theme.extend.colors.brand`) until real hex codes
   are confirmed.
5. **WhatsApp number** — `+94711019770`. Stored as `WHATSAPP_NUMBER` in `.env.example`
   (root) — used for the logged-out "Enroll Now" redirect (Phase 6).

## Phase status

- [x] **Phase 1 — Repo scaffold.** Monorepo (`/frontend`, `/backend`) via npm workspaces,
      ESLint/Prettier, Tailwind configured (placeholder palette), React Router + React
      Query wired in, Express app skeleton with helmet/cors/health check, `.env.example`
      files (root + frontend), `.gitignore` hardened, `/assets/brand/` scaffolded.
- [x] **Phase 2 — Backend core.** JWT access+refresh auth with single-active-session
      enforcement (verified end-to-end: old device's token 401s the instant a new login
      happens), login rate limiting + honeypot + reCAPTCHA v3 verification (dev bypass
      when `RECAPTCHA_SECRET_KEY` is unset and `NODE_ENV !== production`). PostgreSQL
      schema + migration runner (`npm run db:migrate`) for users, pricing_packages,
      announcements, prompt_collection_items; seed script bootstraps the first admin +
      the "All-in-One Package" pricing row. Admin-only CRUD for users, pricing packages,
      announcements, and the Master Prompt Collection placeholder. Switched Express to
      v5 (auto-forwards rejected promises from async handlers to error middleware — with
      every controller written as `async`, v4 would've required wrapping each one).
      WP/Tutor course+category CRUD implemented against a companion WP plugin
      (`wp-plugin/aigate-course-bridge/`) rather than guessing at Tutor Free's REST
      surface, since it's confirmed limited — see that plugin's README for the owner's
      install steps. Node-side proxy routes (`/api/courses`, `/api/categories`) cache
      reads for 60s and invalidate on writes. All of the above tested end-to-end against
      a local Postgres instance, not just typechecked.
- [x] **Phase 3 — Frontend core.** Router + layout shell (sticky header with auth-aware
      nav, footer). `AuthContext`/`useAuth`: access token kept in memory only (never
      localStorage) with the httpOnly refresh cookie silently restoring the session on
      page load. Home page: hero, course grid wired to `GET /api/courses` (loading
      skeleton / graceful "check back soon" error state / empty state — verified all
      three in-browser), placeholder testimonials (flagged for replacement before
      launch). Login page: email/password, honeypot field, reCAPTCHA v3 hook that
      degrades to a dev placeholder token when `VITE_RECAPTCHA_SITE_KEY` is unset,
      mirroring the backend's dev bypass. Contact page: WhatsApp link only — no fake
      contact form, since there's no backend endpoint for one. Pulled the "Enroll Now" ->
      WhatsApp redirect forward from Phase 6 onto the course card CTA itself, since a
      dead button on the course grid would look broken; Phase 6 now only needs the
      floating chat button. Fixed a Phase 2 bug caught while building this: `/api/courses`
      and `/api/categories` list reads required auth, which contradicts CLAUDE.md section
      3 (the Home page course grid must be visible to logged-out visitors — that's the
      whole reason the WhatsApp redirect exists). Split into public `listPublic`
      (published only) and admin-only `listAdmin` (all statuses, for Phase 5). Full flow
      (login, logout, session restore, course grid error state) verified in-browser, not
      just typechecked.
- [x] **Phase 4 — Student dashboard + secure video player.** Student dashboard: any
      announcements + the course grid, reusing the same public course list (per CLAUDE.md
      section 3, "ALL courses accessible to any student role user"). Secure video player
      built against the YouTube IFrame API: `controls:0`/`disablekb:1` plus a transparent
      overlay button (`pointer-events-none` on the mounted iframe) that intercepts every
      click and right-click before it reaches YouTube's own UI — verified in-browser with
      a real public video: playback, pause/seek/speed controls, and the blocked
      context-menu all confirmed working, not just typechecked. Drifting watermark overlay
      (student email, repositions every ~7s). Progress tracking: `course_progress` table,
      reported every 15s and on completion (>=90% watched), gated by a short-lived
      (10 min) `JWT_VIDEO_SECRET`-signed token scoped to `{user, courseId}` — verified the
      ownership check rejects a token minted for a different course (403) and garbage
      tokens (401), not just the happy path. One course = one YouTube video for now
      (`videoId` extended through the companion WP plugin as post meta
      `_aigate_youtube_id`); Tutor's own per-lesson curriculum isn't modeled — revisit if
      the owner needs multiple videos per course. `videoId` is stripped from every
      course list/detail response and only ever handed over by the dedicated
      `/video-session` endpoint, so it never appears in the DOM before an authenticated,
      per-session request. Added self-service `PATCH /api/users/me` (name/password only,
      no role/email — can't self-promote) for the profile page; fixed a bug where
      `AuthContext` didn't refresh after a profile save, so the header kept showing the
      stale name until reload. `GET /api/courses/:id` (single-course read) was
      unauthenticated in Phase 3 with no status filter — would've leaked draft course
      content to anyone guessing an ID; gated behind `requireAuth`. Known gap: there's no
      real public course-landing/detail page (CLAUDE.md section 3 lists one, but it isn't
      assigned to any phase in section 8) — `get()` is admin-oriented for now, reused by
      Phase 5's edit form.
- [x] **Phase 5 — Admin dashboard.** `/admin/*` nested routes behind `AdminRoute` (redirects
      non-admins to `/dashboard`, unauthenticated visitors to `/login` — verified both
      in-browser with a real student account) + `AdminLayout` sidebar. Overview page with
      stat cards (users/courses/announcements/pricing counts, courses card degrading to
      "Unavailable" when WP is unreachable rather than showing a broken 0). Full CRUD UI
      for Users (role assignment, self-delete disabled), Announcements, Pricing Packages
      (cents ⇄ display-currency conversion verified round-trips correctly through the edit
      form), Master Prompt Collection, Categories, and Courses (title/description/status/
      category checkboxes/YouTube video ID). All six verified end-to-end in-browser: created
      a user and an announcement through the admin UI and confirmed the announcement
      appeared on the student dashboard immediately: confirmed the seeded "All-in-One
      Package" renders with the exact strikethrough/discount/badge from CLAUDE.md section
      4; confirmed Courses/Categories show the same graceful WP-unreachable state as the
      public pages rather than crashing, both on list and on a failed create submission.
- [x] **Phase 6 — WhatsApp floating button + logged-out Enroll redirect.** Floating
      bottom-right WhatsApp chat button added in `Layout.tsx`, so it's on every page
      (public, student, and admin) — verified in-browser on Home, Login, and at mobile
      width, correct `wa.me` link target. The logged-out "Enroll Now" -> WhatsApp redirect
      itself was already built and verified back in Phase 3 (pulled forward onto the
      course card CTA rather than leaving it dead until this phase), so there was nothing
      left to build there.
- [x] **Phase 7 — Security hardening + performance pass.**
      **Security**: added a lenient app-wide rate limiter (120 req/min per IP on `/api/*`)
      as defense-in-depth beyond the existing login-specific one — verified both actually
      trigger 429s at their thresholds, not just configured. `app.set('trust proxy', 1)`
      added — Hostinger fronts the app with a reverse proxy, and without this `req.ip`
      (what rate limiting and reCAPTCHA's `remoteip` key off) would resolve to the proxy's
      IP for every visitor, silently making per-IP limiting meaningless once deployed.
      Reviewed CSRF exposure: state-changing routes require a Bearer access token (never
      auto-attached cross-site, unlike a cookie), and the one cookie-based endpoint
      (`/auth/refresh`) already sets `sameSite: 'strict'` — a forged cross-site request
      can't carry it. Concluded a separate CSRF token layer would be redundant complexity
      on top of that, not a gap. Explicit 100kb JSON body limit for clarity. Confirmed
      `npm audit` is clean (0 vulnerabilities) as of this phase.
      **Performance**: route-level code-splitting via `React.lazy` for the course player
      and the entire admin section (only admins ever load it) — cut the shared bundle
      from 101.3kB to 95.9kB gzipped, with ~11kB of admin-only code now loaded on demand;
      verified the lazy chunks actually load correctly in-browser, not just that the build
      produced separate files. Course thumbnails already used `loading="lazy"` since
      Phase 3.
      **SEO**: Open Graph/Twitter card meta tags (og:image and a canonical og:url are
      deferred — no logo yet and the live frontend domain isn't confirmed); `robots.txt`
      and `sitemap.xml` covering only the public marketing pages (Home, Contact) and
      disallowing the auth-gated ones, assuming `aigateacademy.com` as the eventual domain
      — confirm/update against the real deploy domain in Phase 8. Semantic HTML
      (header/main/footer/nav, heading hierarchy) was already in place from Phase 3.
      Lighthouse itself wasn't run (no deployed URL yet to audit against) — worth doing
      once Phase 8 ships something live.
- [x] **Phase 8 — CI/CD pipeline (built) + first deploy (owner action needed).**
      `.github/workflows/deploy.yml`: on every push/PR — install, lint, `npm audit
      --audit-level=high`, build both apps — verified this whole sequence locally
      end-to-end (`npm ci`, lint, audit, both builds, including a production-style
      frontend build with real `VITE_*` env vars, confirming they actually get baked
      into the output bundle). On push to `main` (or manual dispatch), a second job
      rsyncs the builds to Hostinger over SSH, runs migrations, and touches
      `tmp/restart.txt` (the standard cPanel/Passenger convention), then curls the
      health endpoint as a smoke test if configured. The deploy job checks for
      `HOSTINGER_SSH_HOST` and skips itself cleanly (not a failure) if it's unset, so
      this is safe to have merged before Hostinger is wired up. Added
      `frontend/public/.htaccess` — Hostinger's static hosting is Apache-based, and
      without an SPA fallback rule, directly visiting or refreshing any client-side
      route (e.g. `/dashboard`) 404s. Third-party Action versions
      (`burnett01/rsync-deployments`, `appleboy/ssh-action`) were checked against
      their actual current releases rather than guessed.
      **What's NOT done, and can't be by Claude Code**: an actual live deployment.
      That needs real Hostinger SSH credentials, a provisioned database, and GitHub
      repo secrets/variables that only the owner can create — see `DEPLOYMENT.md` for
      the exact one-time setup steps. Once those exist, the next push to `main`
      deploys and smoke-tests automatically; no further action needed from Claude
      Code at that point.

## Owner action items

Everything Claude Code can do without credentials or decisions only the owner can make is
done. What's left, in rough priority order:

1. **Install the WordPress companion plugin** (`wp-plugin/aigate-course-bridge/`) on the live
   site and set `WP_APP_USER`/`WP_APP_PASSWORD` — see that plugin's README. Not done by Claude
   Code since wp-admin is never logged into directly. Until then, `/api/courses` and
   `/api/categories` 500 by design (verified locally: the error surfaces cleanly, it doesn't
   hang or fail silently) — every admin/student page that touches courses degrades gracefully
   in the meantime rather than crashing.
2. **Hostinger + GitHub Actions setup** for Phase 8's CI/CD to actually deploy — see
   `DEPLOYMENT.md` for the full one-time checklist (hPanel Node.js App, SSH keys, database,
   GitHub secrets/variables). The workflow itself is done and tested locally; only the live
   credentials are missing.
3. **Logo + brand hex colors** — drop the file in `/assets/brand/`; Tailwind is currently on a
   placeholder blue palette (`frontend/tailwind.config.js` → `theme.extend.colors.brand`).
4. **Confirm the Master Prompt Collection's real content shape** (open question #3) — currently
   a generic title/content/category placeholder model.
5. **Rotate the WordPress admin password** (flagged in `README-START-HERE.md` step 6) if not
   already done — it was shared in chat prior to this project starting.
6. Once courses exist with real content, revisit whether a genuine public course-landing page
   is still needed (see the Phase 4 entry above — `GET /api/courses/:id` is admin-oriented for
   now) and replace the placeholder testimonials on the Home page before launch.

## Notes for next session

- Backend DB choice: PostgreSQL (per `.env.example` `DATABASE_URL`) — decided in Phase 1
  scaffold since data shape (users, sessions, pricing packages, announcements) is
  relational.
- Local dev Postgres: created a `aigate_lms_dev` database via the Homebrew
  `postgresql@16` service already running on this machine to test every phase end-to-end
  (login, single-session invalidation, all CRUD routes, admin UI, rate limiting). `.env`
  (gitignored) points at it with placeholder-strength secrets — fine for local dev, must be
  replaced with real secrets per `DEPLOYMENT.md` before any real deployment.
