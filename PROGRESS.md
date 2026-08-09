# Build Progress

Tracks phase-by-phase progress per `CLAUDE.md` section 8. Updated after each completed phase.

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
- [ ] **Phase 2 — Backend core.** Auth (JWT + single-session + reCAPTCHA verify), DB
      schema/migrations, WP/Tutor LMS REST client wrapper, CRUD for
      users/courses/categories/announcements/pricing.
- [ ] **Phase 3 — Frontend core.** Routing, layout shell, design system, Home/Login/Contact
      pages.
- [ ] **Phase 4 — Student dashboard + secure video player.**
- [ ] **Phase 5 — Admin dashboard.**
- [ ] **Phase 6 — WhatsApp floating button + logged-out Enroll redirect.**
- [ ] **Phase 7 — Security hardening + performance pass.**
- [ ] **Phase 8 — CI/CD pipeline to Hostinger + first deploy.**

## Notes for next session

- Backend DB choice: PostgreSQL (per `.env.example` `DATABASE_URL`) — decided in Phase 1
  scaffold since data shape (users, sessions, pricing packages, announcements) is
  relational; confirm this still holds at the start of Phase 2.
- Rotate the WordPress admin password (flagged in `README-START-HERE.md` step 6) if not
  already done — it was shared in chat prior to this project starting.
