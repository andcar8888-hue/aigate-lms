# AiGate Academy LMS — Project Brief for Claude Code

> **Amendment (2026-08-10):** The original plan below treated WordPress + Tutor LMS as the
> course content engine. The owner has since directed that this integration be dropped
> entirely — courses, categories, and lessons live only in our own PostgreSQL database, with
> YouTube video IDs pasted in manually per course via the admin panel. Sections 1, 2, 4.3, and
> 6 below are superseded by this; they're left in place as a record of the original plan
> rather than rewritten, since `PROGRESS.md` is the authoritative source for current status.

## 0. How to use this file
Copy this whole folder to your local machine, `cd` into it, run `claude` (Claude Code CLI),
and say: **"Read CLAUDE.md and start with Phase 1."**
Claude Code will act as 4 internal roles while building — reference them by name when you want
to focus on a specific area:

- **@fullstack** — overall architecture, API contracts, React <-> Node <-> WordPress wiring
- **@backend-admin** — Node.js backend, admin panel logic, auth, DB schema, video security
- **@ui-ux** — React components, layout, branding, responsiveness, animations
- **@qa** — testing, edge cases, security holes, performance checks before each deploy

Claude Code should update `PROGRESS.md` after every completed phase so work can resume anytime.

---

## 1. Project Summary
A modern LMS website for **AiGate Academy**. Existing WordPress site at aigateacademy.com
already has **Tutor LMS** installed with courses. We are building a **headless setup**:

- WordPress + Tutor LMS = course content storage/management engine (via REST API)
- New **React** frontend (public site + student dashboard + admin dashboard)
- New **Node.js/Express** backend = API layer between React and WordPress, and owns its own
  database for things Tutor LMS doesn't handle (sessions, video security, pricing packages,
  announcements, device limits)

WordPress wp-admin stays as the source of truth for course *content* (video, lessons, curriculum),
but is no longer the user-facing site. Do NOT touch or log into the live wp-admin directly —
all course reads/writes happen through the Tutor LMS / WP REST API using an application password
or JWT, generated once and stored in `.env` (never hardcoded, never committed).

## 2. Tech Stack
- Frontend: React 18 + Vite + TypeScript, TailwindCSS, React Router, React Query
- Backend: Node.js + Express (or Fastify), TypeScript
- Backend DB: PostgreSQL (or MongoDB — decide in Phase 1 based on data shape)
- CMS/Course engine: existing WordPress + Tutor LMS (read/write via REST API)
- Auth: JWT (access + refresh tokens), bcrypt password hashing, Google reCAPTCHA v3 on login
- Video: YouTube unlisted/private videos, custom secure embed wrapper
- Hosting: Hostinger (VPS or shared with Node support — confirm plan supports Node process)
- CI/CD: GitHub repo -> GitHub Actions -> auto deploy to Hostinger on push to `main`

## 3. Site Map & Pages

### Public
- Home — hero, course list/grid, testimonials, footer, floating WhatsApp button
- Login page — email/password + reCAPTCHA v3 (invisible)
- Contact Us page
- Course landing/details page (public preview, "Enroll Now")

### Student (after login)
- Student Dashboard — enrolled courses (ALL courses should be accessible to any "student" role
  user, per requirement — no per-course restriction for now)
- Course Player — secure video embed, progress tracking, speed/quality controls preserved
- Profile / settings

### Admin (after login, role = admin only)
- Admin Dashboard (overview stats)
- Users — add / edit / delete, assign role (student/admin)
- Courses — add / edit / delete, categories add/edit/delete (writes through to Tutor LMS)
- Announcements — CRUD, shown on student dashboard
- Pricing Packages page management — CRUD; seed one package:
  - "All-in-One Package" — current price Rs. 5000 (strikethrough), discounted price Rs. 4000,
    "Limited Time Offer" badge
- "Master Prompt Collection" — a menu item/section that behaves like a special course/resource
  (confirm exact content type with owner before building — treat as its own content model,
  not a real prompt library, until specified)

### Global
- Floating WhatsApp chat icon (bottom-right, all pages)
- **Not-logged-in user clicks "Enroll Now" -> redirect straight to WhatsApp** (wa.me link with
  prefilled message mentioning the course name), instead of a normal cart/checkout flow.

## 4. Critical Feature Specs

### 4.1 Auth & Access Control
- Roles: `admin`, `student`. Only admin can create other admin accounts (no public admin signup).
- Login page has reCAPTCHA v3 + rate limiting (max attempts per IP/email) + basic bot/scam
  protection (honeypot field, IP throttling, optional Cloudflare in front of Hostinger).
- **Single active session per account**: on new login, invalidate the previous session/JWT
  (store `currentSessionId` per user in DB; old device's next API call gets 401 -> auto-redirect
  to login = "logged out" experience).

### 4.2 Video Security (be realistic with the client about limits)
Achievable:
- Videos are YouTube "Unlisted" (never fully public), embedded through our own signed wrapper
  (short-lived signed token per view session, tied to logged-in user + course enrollment).
- Disable right-click / context menu over the player.
- Disable direct link copy (no visible YouTube URL, custom obfuscated player UI, disable "Copy
  video URL" via YT embed params + overlay).
- Prevent easy devtools "open in new tab" by not exposing raw iframe src in the DOM without token.
- Custom controls for speed/quality using the YouTube IFrame API (so speed/quality controls stay
  functional even inside the locked-down player).
- Watermark overlay (student email/name, semi-transparent, moving) to discourage screen recording
  redistribution.
NOT technically achievable by any website (be upfront about this with the client):
- Fully blocking OS-level screen recording — no browser can prevent this. We mitigate with
  watermarking + session/device tracking, not a hard block.

### 4.3 Course Data Flow
- Courses/categories/lessons: Admin dashboard actions call our Node API -> Node API calls
  WP/Tutor LMS REST API to create/update/delete -> response cached briefly and shown in our UI.
- Confirm during Phase 2 which Tutor LMS REST endpoints are available on the installed version;
  if Tutor's native REST is too limited, build a small companion WP plugin exposing the exact
  endpoints we need (course CRUD, category CRUD) authenticated via WP Application Passwords.

### 4.4 Branding
- Logo attached separately by owner (white version, transparent background).
- Color palette: derive primary palette FROM the logo colors + white/dark neutral background
  (confirm exact hex codes once logo file is available in the repo under `/assets/brand/`).
- Design direction: modern, minimal, advanced, clean whitespace, subtle motion/micro-interactions,
  fully responsive, accessible (proper contrast, keyboard nav).

## 5. Non-functional requirements
- Performance: Lighthouse 90+ target, image lazy-loading, code-splitting, CDN for static assets,
  gzip/brotli, minimal bundle size.
- Security: helmet.js headers, rate limiting, input validation/sanitization, HTTPS-only cookies
  for refresh tokens, CSRF protection on state-changing routes, dependency audit in CI.
- SEO basics: meta tags, sitemap.xml, semantic HTML on public pages.

## 6. Environments & Secrets
- `.env.example` committed, real `.env` never committed (add to `.gitignore` immediately).
- Needed secrets (to be filled by owner, NOT by Claude): WP application password/JWT secret,
  reCAPTCHA site+secret key, JWT signing secret, DB connection string, WhatsApp number.

## 7. Git & Deployment Workflow
1. `git init` locally (Phase 1), commit early and often, meaningful commit messages.
2. Push to a GitHub repo (private) created by the owner.
3. GitHub Actions workflow: on push to `main` -> build frontend, run backend tests -> SSH/deploy
   to Hostinger (or trigger Hostinger's Git-based deployment if the plan supports it).
4. Confirm Hostinger plan type in Phase 1 (shared hosting vs VPS) — Node.js apps need either
   Hostinger's Node.js hosting feature or a VPS; shared hosting alone will NOT run Express.

## 8. Build Phases (do these in order, update PROGRESS.md after each)
- **Phase 1** — Repo scaffold: monorepo structure (`/frontend`, `/backend`), tooling, linting,
  `.env.example`, `.gitignore`, base README, confirm Hostinger plan type with owner.
- **Phase 2** — Backend core: auth (JWT + single-session + reCAPTCHA verify), DB schema/migrations,
  WP/Tutor LMS REST client wrapper, basic CRUD for users/courses/categories/announcements/pricing.
- **Phase 3** — Frontend core: routing, layout shell, design system (colors/typography from logo),
  Home, Login, Contact pages.
- **Phase 4** — Student dashboard + secure video player (YouTube IFrame API + token gating).
- **Phase 5** — Admin dashboard: users, courses, categories, announcements, pricing packages UI.
- **Phase 6** — WhatsApp floating button + logged-out "Enroll Now" -> WhatsApp redirect.
- **Phase 7** — Security hardening + performance optimization pass (@qa leads this).
- **Phase 8** — CI/CD pipeline to Hostinger + first real deploy + smoke test.

## 9. Open questions to confirm with owner before/while building
1. Hostinger plan type (shared / Node-supported / VPS)?
2. Exact Tutor LMS version + whether Tutor LMS Pro (affects REST API availability)?
3. "Master Prompt Collection" — what content type is this exactly?
4. Logo file + exact brand hex colors.
5. WhatsApp business number for the Enroll redirect.
