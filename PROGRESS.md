# Build Progress

Tracks phase-by-phase progress per `CLAUDE.md` section 8. Updated after each completed phase.

**All 8 phases are built and committed.** The codebase is feature-complete against the brief.
What's left is entirely on the owner's side — see "Owner action items" below — not further
building: confirming the Master Prompt Collection's real shape, and doing the one-time
Hostinger + GitHub secrets setup in `DEPLOYMENT.md` before the CI/CD pipeline can actually
deploy. (Logo/brand colors were provided and applied 2026-08-10 — see the Rebrand entry below.)

## Architecture change — 2026-08-10: courses moved off WordPress entirely

The original plan (see `CLAUDE.md` sections 1, 2, 4.3) treated WordPress + Tutor LMS as the
course content engine, read/written via a companion REST plugin (`wp-plugin/`). The owner
directed dropping this integration completely: courses, categories, and the course/category
join table now live in our own Postgres schema (`backend/migrations/006`–`009`), managed
entirely through `/admin/courses` and `/admin/categories`. YouTube video IDs are pasted in
manually per course, exactly as before — that part of the design didn't change.

What this took:
- New tables: `categories`, `courses`, `course_categories` (join table), and `course_progress`
  rebuilt with a real UUID FK into `courses` instead of a bare WordPress post ID integer.
- New `course.repository.ts` / `category.repository.ts` (raw `pg` queries, same pattern as
  every other repository in this codebase) replacing `services/wp/wpClient.ts` and
  `services/wp/courseBridgeClient.ts`, both deleted along with `wp-plugin/` entirely.
- Course/category IDs changed from WordPress's numeric post IDs to UUIDs — cascaded through
  `progress.repository.ts`, `progress.controller.ts`, `videoSession.service.ts`, and every
  frontend type/hook/page that touched a course or category ID.
- The `TtlCache` utility (previously caching WP HTTP round-trips) was deleted — a local
  Postgres query doesn't need a 60s cache in front of it the way an external REST call did.
- Slug uniqueness (courses and categories both need one, previously WordPress's job) is now
  handled by `backend/src/utils/slugify.ts`.
- All the "WordPress unreachable, degrades gracefully" UI copy in the admin pages was removed
  since that failure mode no longer exists — courses/categories now behave exactly like every
  other resource in this app (pricing packages, announcements): a normal DB-backed CRUD
  screen, no external dependency, no 500s from a companion service.

What *didn't* change: the video-security design (`videoId` stripped from every course
list/detail response, only handed over by the token-gated `/video-session` endpoint), the
public/admin split on course reads (`listPublic` = published only, `listAdmin` = every
status), and the one-course-one-video model. Those were storage-agnostic decisions in the
first place.

Deployment gets simpler as a result — see the (removed) WordPress steps that used to be in
`DEPLOYMENT.md`. Hosting now only needs the Node backend + Postgres + Hostinger's Node.js
hosting, nothing WordPress-related.

Verified end-to-end after the refactor: created, edited (title/status/content/video ID),
category-assigned, and deleted a course through the admin UI; confirmed it persisted correctly
in Postgres via direct `psql` queries at each step; confirmed zero requests to any WordPress
host occur anywhere in the app (there's no code path left that could make one — the WP client
files are gone, not just unused).

## Feature — 2026-08-10: Course → Lessons model

Courses no longer hold a single video. A course now contains multiple ordered **lessons**,
each with its own featured image, YouTube video, optional attachment, and per-user completion
tracking. This was an explicit owner request, not part of the original 8-phase plan.

What this took:
- New tables: `lessons` (title, `featured_image`, `video_id`, `attachment_type` enum
  `none|pdf|link` with a CHECK constraint tying the attachment columns to the type, `sort_order`,
  cascade-deletes with its course) and `lesson_progress` (replaces `course_progress`,
  `UNIQUE(user_id, lesson_id)`, sticky `completed_at`). `courses.video_id` was dropped —
  courses are now just a title/description/status/category container.
- File uploads: `multer`-based `POST /api/uploads/image` and `/pdf` (admin-only, 5MB/20MB
  limits, mimetype-filtered), disk storage under `backend/uploads/{images,pdfs}/` (gitignored,
  excluded from the deploy rsync's `--delete` — see the Phase 8 entry and `DEPLOYMENT.md`),
  served via `express.static` with a route-scoped `Cross-Origin-Resource-Policy: cross-origin`
  override (Helmet's default `same-origin` CORP would otherwise block the frontend's `<img>`/
  `<a>` tags from loading them, since CORP applies to plain resource loads independently of
  CORS/fetch).
- `lesson.repository.ts` / `lessonProgress.repository.ts` follow the same raw-`pg` pattern as
  every other repository; `listCompletedLessonIds` batches the per-user completion lookup
  across a whole lesson list to avoid N+1 queries. Reordering validates the submitted ID list
  against the course's actual lesson rows (set equality) before writing any `sort_order`, so a
  crafted request can't move a lesson into a different course.
- Video-session tokens are now scoped to `{user, lessonId}` instead of `{user, courseId}` —
  the token-gated embed, watermark, disabled right-click, custom speed/quality controls, and
  fullscreen (Fullscreen API on the player container, not the iframe, so the watermark/controls
  stay visible) all carried over unchanged, just re-scoped per lesson.
- Frontend: `CourseDetailPage` (lesson list with thumbnails + a "Completed" badge per lesson)
  replaces the old single-video `CoursePlayerPage`; `LessonPlayerPage` renders the player plus
  a conditional "Download PDF"/"Open Link" button (nothing renders when the attachment type is
  `none`). Admin gets a new `/admin/courses/:id/lessons` page (`AdminLessonsPage.tsx`): add/
  edit/delete, image + PDF upload with inline previews, a None/PDF/Link attachment toggle, and
  up/down reorder buttons. `extractYoutubeId()` (new `lib/youtube.ts`) accepts a pasted ID or
  full YouTube URL (watch/embed/shorts/youtu.be).
- Completion detection: the player's `onStateChange` fires the progress callback immediately on
  `YT.PlayerState.ENDED`, in addition to the existing periodic ~15s ping; the backend marks a
  lesson complete at >=90% watched, same threshold as the old course-level tracking.

Verified end-to-end in-browser as the owner requested: created a course with 3 lessons (each
with its own featured image upload), one with a PDF attachment, one with an external-link
attachment, one with no attachment; confirmed the attachment toggle correctly shows/hides the
right input and that no button renders for the "none" lesson; logged in as a separate test
student account, watched the first (short, public-domain) lesson video to completion at 2x
speed, and confirmed the "Completed" badge appeared on that lesson back on the course page;
confirmed the "Open Link" button on the second lesson points at the exact URL entered in the
admin form; confirmed the up/down reorder buttons persist correctly. Also re-verified the
watermark (student email), disabled right-click surface, and custom controls (play/pause,
speed, fullscreen) all still work per-lesson.

This supersedes the "one course = one YouTube video" model described in the Phase 4 and
Phase 5 entries below — `courses.video_id` and the old course-level `/video-session` and
`/progress` endpoints no longer exist.

## Rebrand — 2026-08-10: logo, brand colors, course featured image, contact info

The owner supplied the real logo (`frontend/src/assets/brand/logo.png`, a green/gold crest)
and asked for it to replace the placeholder blue theme sitewide, plus a course-level cover
image (distinct from each lesson's own image) and real contact details.

What this took:
- **Colors sampled directly from the logo pixels**, not guessed: decoded the PNG in a small
  Python script and took the two dominant non-white/non-black colors — `#02490F` (deep forest
  green) and `#C8AF04` (mustard gold). Built full 50–950 Tailwind scales off each
  (`frontend/tailwind.config.js` → `theme.extend.colors.brand` / `.accent`), replacing the
  placeholder blue palette in the one place the whole app reads color from. Because every
  component already referenced `brand-*` classes (never raw hex), the new palette propagated
  sitewide with no per-component changes needed for buttons/links/active-nav/focus rings —
  confirmed by grepping for every `bg-brand-*`/`text-brand-*` usage first, rather than assuming.
  Found and fixed the few spots that had drifted onto hardcoded `slate-900`/`slate-700` instead
  of the brand palette (the logged-in "Start Learning" course-card CTA, the lesson PDF/Link
  attachment buttons) and gave the "Limited Time Offer" pricing badge (previously plain table
  text) an actual `accent-100`/`accent-800` badge treatment — the one deliberate use of gold as
  a highlight color rather than a primary one, per the brief.
- **Logo usage**: added to the header (paired with the "AiGate Academy" wordmark, since the
  crest alone is illegible at 40px — the text carries legibility, the crest carries brand
  recognition) and the footer, both via a plain `<img>` import (Vite hashes/optimizes it into
  the build automatically).
- **Course featured image** — new, purely additive `courses.featured_image` column
  (migration `013_course_featured_image.sql`, nullable `ALTER TABLE ... ADD COLUMN`, no drops).
  The pre-existing `courses.thumbnail` column was already dead (never settable through any API
  path, always `null`) — left untouched rather than dropped, since the brief was explicit about
  this being additive-only; `featured_image` is simply what the API now reads/writes instead.
  Wired through `course.repository.ts` (create/update), the zod schema in
  `courses.controller.ts`, and reused the exact upload pattern lessons already established
  (`POST /api/uploads/image` → relative path → `toUploadUrl()` on render) rather than building a
  parallel one. Renders on the admin course form (new upload field), the home page course grid
  and student dashboard (`CourseCard.tsx`), and at the top of the course landing page
  (`CourseDetailPage.tsx`) — visually distinct from the lesson thumbnails listed below it.
- **Contact info**: `VITE_WHATSAPP_NUMBER`/`WHATSAPP_NUMBER` were already correctly set to
  `94711019770` in both `.env` files from Phase 6 — nothing to change there. The contact email
  (`aigateacademy@gmail.com`) was genuinely new — no placeholder existed anywhere to replace —
  added as a `mailto:` link on the Contact page (next to the WhatsApp CTA) and in the footer.

Verified end-to-end after the migration: `SELECT count(*)` on `courses`/`lessons` before and
after running the new migration confirmed the same 2 courses / 4 lessons survived untouched;
re-checked in the admin panel that both courses' titles, statuses, and lesson counts were
unchanged. Then, in-browser as the admin: uploaded a real featured image to a course and
confirmed it appeared on the home page course card and the course landing page; visually
checked Home, Login, Contact, course landing, student dashboard (via the "Start Learning" CTA
color fix), and the Admin Overview/Courses/Pricing pages for consistent green/gold/white
styling. Frontend and backend both typecheck/build clean.

Open question #4 below is now resolved by this work.

## Feature — 2026-08-10: Course completion certificate (locked → WhatsApp request)

Owner request: an optional certificate image per course, shown locked to a student until they
finish every lesson, then unlocked with a button that opens WhatsApp with a prefilled
certificate-request message.

What this took:
- Another purely additive column, `courses.certificate_image` (migration
  `014_course_certificate_image.sql`), following the exact same pattern as `featured_image` a
  few commits earlier — same repository/controller/admin-form/upload wiring, just a second
  independent field (separate upload input, separate uploading-state, separate preview) so the
  two images can be set independently.
- No new backend concept for "course completed" — the lesson list endpoint already returns a
  `completed` boolean per lesson (from the lessons feature's per-user progress tracking), so
  `CourseDetailPage.tsx` just computes `lessons.length > 0 && lessons.every(l => l.completed)`
  client-side. Nothing to add server-side.
- New `buildWhatsAppCertificateRequestUrl(courseName)` in `lib/whatsapp.ts`, mirroring the
  existing enroll/contact URL builders — reuses the same `VITE_WHATSAPP_NUMBER` env var, no new
  config.
- UI: a "Certificate" section on the course landing page, below the lesson list. Locked state is
  the certificate image under a semi-transparent dark overlay with an inline SVG lock icon and
  "Complete all lessons to unlock" — no icon library added, just one small `<svg>` component,
  consistent with this codebase's near-zero-dependency approach. Unlocked state removes the
  overlay and shows a "Request Your Certificate" button (`bg-brand-600`, same primary-button
  language as the rest of the site) linking to the WhatsApp URL.

Verified end-to-end in-browser: uploaded a certificate image to the 1-lesson "Beginner" course
through the admin form; confirmed the locked overlay + lock icon rendered on the course page
before the lesson was watched; force-completed the lesson (seeked the video near its end so the
player's natural `ENDED` event fired, exactly like a real viewer finishing it) and confirmed the
lock disappeared and the "Request Your Certificate" button appeared, with its `href` decoding to
the exact expected message: `Certificate request: I've completed "Beginner – Ai Character Video
Generation" at AiGate Academy and would like to request my certificate.` Also confirmed the
migration didn't touch the existing 2 courses / 4 lessons. Both apps typecheck/build clean.

## Feature — 2026-08-10: Home page hero redesign (two iterations)

Owner pasted a shadcn/Next.js component (dark 3D hero with an interactive Spline scene,
`@splinetool/react-spline`, framer-motion, a `components/ui` shadcn setup) as a "template" for
the hero section, alongside an instruction that initially read as contradicting it: white
background, green/yellow accents. This project has none of shadcn/Next.js/Spline/framer-motion
— it's plain Vite + React + Tailwind. Rather than bolting on an unrelated framework and a heavy
3D dependency, flagged the conflict and asked how to proceed.

**First pass**: owner chose to keep the two-column layout idea (headline left, visual right) but
rebuild it on a white section background — a white card holding the crest logo with two soft
blurred gradient circles behind it, plus floating stat chips, zero new dependencies.

**Follow-up**: owner clarified further — build the hero *structurally* like the pasted template
(the dark card + mouse-tracking spotlight glow), just swap the template's black for emerald
green, keeping the site's real headline/description/buttons instead of the demo's placeholder
"Interactive 3D" copy. Rebuilt again: the hero is now one large rounded card
(`bg-gradient-to-br from-brand-900 to-brand-800`) sitting on the white page, replicating the
pasted demo's structure (Card + Spotlight + split content) without adding any of its
dependencies — the mouse-tracking spotlight glow is a ~15-line `onMouseMove` handler computing
cursor position relative to the card and rendering a `radial-gradient` at that point (a
plain-CSS/React equivalent of the `ibelick/spotlight` package, no framer-motion needed). Left
side: gold "AI-POWERED LEARNING" badge, white/light-green gradient-text headline, light
description text, a white "Browse Courses" button (inverted from the site's usual
`bg-brand-600`, since brand-600 would have low contrast against this now-dark card) and an
outlined "Contact Us" button. Right side: the crest logo with a soft gold glow behind it,
replacing the demo's Spline scene. Rest of the page (courses grid, testimonials, header, footer)
is untouched and stays white, per the original instruction — only the hero card itself went
dark emerald.

Verified in-browser at desktop and mobile widths (mobile stacks the card's two halves), and
confirmed the spotlight's `onMouseMove` handler updates the gradient position on real mouse
events (dispatched a synthetic `mousemove` and read back the computed inline style). Frontend
builds and lints clean. Zero new npm packages across both iterations.

## Feature — 2026-08-10: Full-width layout

Owner asked to make the site full width. Every page had been built around a consistent
`mx-auto max-w-6xl px-4 sm:px-6` container (the site's de facto max content width, 1152px),
which left large empty side margins on wide monitors.

What this took: removed that `max-w-6xl` cap (and the now-pointless `mx-auto`) from every
site-shell and content-browsing container — `Header`, `Footer`, `AdminLayout`, all three
`HomePage` sections (hero, courses, testimonials), and `StudentDashboardPage` — replacing it
with responsive edge padding (`px-4 sm:px-6 lg:px-10 xl:px-16`) so they now span the full
browser width. Added an `xl:grid-cols-4` breakpoint to the course grids (home page and student
dashboard) so cards don't get too wide with more courses/four-plus columns' worth of real
estate to fill.

`CourseDetailPage` and `LessonPlayerPage` got a variant of the same treatment: the outer
container is full width (so the page background is edge-to-edge, consistent with the rest of
the site), but the actual content — the lesson list rows, the certificate section, the video
player — stays wrapped in an inner `mx-auto max-w-4xl`. This was a deliberate adjustment after
visually checking the change at 1920px: a single-column list of lesson rows stretched
completely edge-to-edge looked sparse and empty (a large gap between the title and the far-right
edge of the row), the standard problem with de-capping reading-width content. Capping just the
inner content column while the page shell stays full width is the same pattern virtually every
"full width" site actually uses (YouTube, Udemy, etc.) — full-bleed chrome, a comfortable
reading column for content that's inherently list/paragraph-shaped.

Left untouched, deliberately: `LoginPage`, `ProfilePage`, `ContactPage` (their own narrow
`max-w-md`/`max-w-2xl` wrappers are appropriate for a form or two buttons — full-bleed on those
would look broken, not "full width" done well), and all micro-widths (form inputs, the
certificate image's `max-w-sm`, the hero paragraph's `max-w-lg`).

Verified in-browser at 1920px and mobile widths, logged in as both admin and via the public
home page: header/footer/admin dashboard/student dashboard all now fill the viewport; course
detail and lesson player pages show a full-width page with a centered, readable content column
instead of edge-to-edge sparse rows. Frontend builds and lints clean.

**Follow-up same day**: owner asked for the header's own inset removed (it still had
`lg:px-10 xl:px-16` on top of the base `px-4 sm:px-6`, padding not applied anywhere else) —
dropped back to just `px-4 sm:px-6` so the logo/nav sit closer to the true edge. Also brightened
the hero card, which read as too close to black — changed the gradient from
`from-brand-900 to-brand-800` (the two darkest, near-black stops in the palette) to
`from-brand-600 to-brand-800`, a noticeably more vibrant emerald while keeping enough depth for
the white heading text to stay readable.

## Feature — 2026-08-10: shadcn/ui + Spline 3D hero (reversal of the earlier "no dependencies" call)

Earlier the same day, the owner had explicitly declined a pasted shadcn/Next.js/Spline 3D
component as a hero reference — this project had (and mostly still has) a deliberate
zero-extra-dependency approach, and the owner chose a plain-CSS/React reimplementation instead
(see the "hero as emerald spotlight card" entry above). The owner then came back with the exact
same component, this time far more explicit and detailed (real Sinhala marketing copy already
written, the literal Spline scene URL, "keep the component structure... exactly as specified...
do not swap it for anything else") — a deliberate, unambiguous reversal, not a repeat of the
earlier ambiguous paste. Built it as specified rather than re-raising the same objection twice.

What this took:
- **shadcn/ui conventions, added manually rather than via the interactive CLI** (which needs a
  TTY and would prompt for choices — not viable non-interactively, and riskier than just writing
  the files it would have generated): `components.json`, `src/lib/utils.ts` (the `cn()` helper,
  `clsx` + `tailwind-merge`), and a `@/*` → `./src/*` path alias added to both
  `tsconfig.app.json` and `vite.config.ts` (via `fileURLToPath(new URL(...))`, the
  ESM-safe pattern since this is a `"type": "module"` package — plain `__dirname` isn't
  available). `src/components/ui/` now holds `card.tsx` (the standard unmodified shadcn Card),
  `splite.tsx`, and `spotlight.tsx` — all three created verbatim from the owner's spec, with two
  narrow, justified exceptions: dropped the `'use client'` directives (a Next.js App Router
  no-op in a Vite app — meaningless here, not a functional change) and removed the `fill` prop
  from the `<Spotlight>` usage in `Hero.tsx` (the reference demo passes `fill="white"`, but
  `SpotlightProps` never actually declares or uses a `fill` prop — it's dead in the original
  too, just not caught there because it wasn't typechecked as strictly; this codebase's
  `noUnusedLocals`/strict TS setup surfaced it as a real compile error).
- New dependencies (versions confirmed via `npm view` before installing, per this project's
  established practice of never guessing): `@splinetool/react-spline@4.1.0`,
  `@splinetool/runtime@1.12.98`, `framer-motion@13.0.0`, `clsx@2.1.1`, `tailwind-merge@3.6.0`.
- New `src/components/home/Hero.tsx`: a full-viewport (`min-h-screen md:h-screen`) `Card` with
  the emerald background the owner asked for (`bg-brand-950`, this codebase's own darkest
  logo-sampled green, rather than Tailwind's generic stock `emerald-950` token — matches "the
  site's existing brand emerald" more literally than a same-named-but-different built-in color
  would), the mouse-tracking `Spotlight` glow, the exact Sinhala headline/body copy and "Limited
  Launch Offer" pricing badge the owner supplied, a "Courses බලන්න" CTA linking to `#courses`,
  and the Spline scene at the owner's exact URL
  (`https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode`) on the right half. This
  **replaces** the previous "emerald spotlight card" hero built earlier the same day — keeping
  both would have put two different headlines/CTAs stacked on top of each other.
- Wired in as the first thing in `HomePage.tsx`, above the course grid.
- One real bug found and fixed during mobile testing: `Spotlight`'s own `useEffect` forcibly
  sets `parent.style.overflow = 'hidden'` via JS (independent of any Tailwind class), so a fixed
  `h-screen` clipped the Spline scene on narrow viewports once the (longer, wrapping) Sinhala
  text pushed the natural content height past one mobile viewport. Fixed by using
  `min-h-screen` on mobile and only switching to a hard `h-screen` at the `md:` breakpoint —
  `min-height` doesn't establish a definite height, so the `h-full` children fall back to
  content-based sizing on mobile (per CSS spec) while still getting the fixed-height flex
  layout needed on desktop.

**Bundle size, flagged transparently rather than silently accepted**: the Spline runtime pulls
in its own physics/gaussian-splat/opentype dependencies — the production build now has a
~2MB/585KB-gzipped `react-spline` chunk and a ~2MB/727KB-gzipped `physics` chunk. Both are
lazy-loaded (the `splite.tsx` component wraps the `Spline` import in `React.lazy` + `Suspense`,
exactly as specified), so they don't block the initial page paint, but they will download
immediately once the home page mounts, since the Hero isn't behind any additional gate. This is
an inherent cost of the 3D scene the owner explicitly asked to keep, not an implementation
shortcut — worth knowing before a Lighthouse pass.

Verified in-browser: the 3D scene loads and renders, the Sinhala headline/body/badge/button text
displays correctly with no encoding issues, the spotlight's hover state was confirmed to toggle
correctly on a dispatched `mouseenter`/`mousemove` (its position uses a physics spring that
animates over real frames, which a synchronous test script can't fully observe — the opacity/
hover-boolean state change, which is instant, was checked directly instead), and both desktop
and mobile widths render without the clipping bug described above. Frontend builds and lints
clean.

**Follow-up same day — spotlight color + ambient particles**: the mouse-tracking spotlight was
white/neutral (`from-emerald-50 via-emerald-100 to-emerald-200`, a holdover from the original
reference's neutral-gray version); recolored to a low-opacity gold matching the logo's mustard
accent (`from-accent-300/40 via-accent-200/20 to-transparent`, using this codebase's own accent
palette rather than Tailwind's generic `amber-*`).

Also added a subtle drifting-particle layer (`src/components/home/HeroParticles.tsx`) behind the
hero content: ~24 small gold dots, randomized position/size/duration/delay/horizontal-drift,
fading in/out as they float upward. Implemented as plain absolutely-positioned `<span>`s driven
by a single shared CSS `@keyframes` (`particle-drift`, added to `tailwind.config.js`) rather than
a canvas render loop or framer-motion per-particle — each particle's individual timing/drift
comes from inline-style CSS custom properties (`--drift-x`, `--particle-opacity`) read by the one
keyframe, so the animation cost is native CSS (GPU-composited transform/opacity), not JS running
every frame. Generated once via `useMemo` so particles don't reshuffle on re-render.

Verified in-browser: the spotlight's applied classes were confirmed to include the new gold
gradient and toggle to `opacity-100` on a dispatched hover event; the particle layer renders
correctly (visible gold flecks at varied size/brightness) behind the text and Spline scene at
both desktop and mobile widths, without visually competing with the headline. Frontend builds
and lints clean.

## Feature — 2026-08-10: Testimonials scrolling-columns section

Owner supplied another shadcn-style reference component (three infinitely-scrolling columns of
testimonial cards, mask-fade top/bottom) to replace the static 3-card testimonials grid that had
been sitting at the bottom of the Home page since Phase 3 (always placeholder English copy, never
replaced with real content). Owner supplied real Sinhala/English testimonials this time, so this
also resolves that long-standing placeholder.

What this took:
- The reference imports from `motion/react` (the newer standalone `motion` package, name-only
  distinct from `framer-motion` which this project already has installed for the Hero's
  Spotlight). Confirmed `motion/react` doesn't resolve here and that `framer-motion` already
  provides the same `motion` component/hook API the reference needs — consolidated on the
  already-installed package rather than adding a second, largely-redundant animation library
  (the owner explicitly allowed this judgment call).
- `src/components/ui/testimonials-columns-1.tsx`: same structure as the reference (each column
  renders its testimonial list twice back-to-back, then animates `translateY: -50%` on an
  infinite linear loop, producing a seamless scroll), with the one substantive change the owner
  asked for — the `image` prop (a photo URL) is gone entirely. Replaced with `InitialAvatar`: a
  circular div showing the person's first-name initial, background alternating `bg-brand-600`/
  `bg-accent-600` by index, white bold text. No `<img>` tag exists anywhere in this component, so
  there's no possibility of a broken-image icon — guaranteed by construction, not just by testing.
- `src/components/home/Testimonials.tsx`: the owner's exact eyebrow badge, Sinhala heading, and
  6 testimonials (Sinhala/English mixed, matching the real course content — Facebook/TikTok
  monetization, AI video creation), split 2/2/2 across the three columns (owner's own suggested
  split for 6 items against a reference built for 9). Restyled from the reference's generic
  `bg-background`/neutral-border look to this site's actual theme: `bg-brand-50` badge, white
  cards with a `shadow-brand-900/5` tint instead of a generic shadow token, `bg-slate-50` section
  background matching the same tone used elsewhere on this page.
- Replaces the old static testimonials block in `HomePage.tsx` (and its always-placeholder
  `TESTIMONIALS` constant, now deleted) — keeping both would have meant two different
  testimonials sections with different content and layouts back to back.

**Screenshot tooling limitation, noted for the record**: verifying this section required
scrolling past the Hero's Spline 3D canvas, and the in-session browser tool's screenshot capture
reliably returned solid black for any scroll position on this page once the Spline hero exists
in the DOM — reproduced repeatedly across a fresh tab, added wait time, and even with the WebGL
`<canvas>` element itself hidden via `visibility:hidden` (which ruled out the canvas specifically
as the cause). This is a capture-tool artifact, not a rendering defect — `get_page_text` and
direct DOM/computed-style inspection both confirm the section is correct: all 6 testimonials
present with exact Sinhala/English text, 12 avatar elements (6 × the component's own built-in
double-render for the seamless loop), computed avatar background colors alternating exactly
`rgb(11, 101, 28)` (`brand-600`) / `rgb(157, 138, 7)` (`accent-600`), correct badge/card/heading
colors and text, and — checked separately at mobile viewport width — the second and third
columns compute to `display: none` as their `hidden md:block`/`hidden lg:block` classes intend,
leaving the single first column visible on small screens. Frontend builds and lints clean.

## Feature — 2026-08-10: 3D-tilt course cards

Owner supplied a shadcn-style reference component (`CourseTiltCard` — mouse-tracking 3D
perspective tilt via framer-motion, `translateZ` layering for depth) to replace the flat course
cards on the Home page grid and the Student Dashboard's course grid.

What this took:
- `src/components/ui/3d-card.tsx`: the component as specified, colors adapted to this codebase's
  own `brand`/`accent` tokens instead of the reference's generic `emerald`/`amber` (owner
  explicitly called this out as intentional) — `border-brand-900/20`, `bg-brand-600/30` /
  `hover:bg-brand-600/50` on the primary button, `ring-accent-300/30`. `lucide-react` (for the
  `ArrowUpRight` icon) was the one new dependency — version confirmed via `npm view` before
  installing, `framer-motion` was already present from the Hero work.
- `CourseCard.tsx` rewritten as a thin adapter mapping a real `Course` to the tilt card's props:
  `subtitle` falls back from category name to a lesson count when a course has no category;
  `imageUrl` falls back to a new on-brand placeholder SVG (`assets/course-placeholder.svg` — a
  simple gradient + graduation-cap outline in the brand palette, no external stock imagery) when
  `featured_image` is unset; `actionText`/`onActionClick` branch on `useAuth()`'s `user` —
  logged-out clicks open the existing WhatsApp enroll URL via `window.open`, logged-in clicks
  `navigate()` to the course page. Both grids (`HomePage.tsx`, `StudentDashboardPage.tsx`) moved
  from a CSS grid to `flex flex-wrap gap-8` (Home centers the row, Dashboard left-aligns it,
  matching each page's existing heading alignment) since the tilt card has a fixed intrinsic
  size (`w-80 h-[26rem]`) rather than being a stretchy grid cell.
- **A real framer-motion bug found and fixed along the way**: the reference's tilt mechanic uses
  a `useMotionValue` source plus a separate `useSpring(source, config)` "following" it. In this
  project's installed framer-motion version, that "follow" pattern's spring never actually
  animates — traced (via direct motion-value inspection, ruling out event dispatch, stale DOM
  references, and React StrictMode double-invocation as causes) to the specific
  `useSpring(motionValue, options)` call path. Fixed by switching to the pattern already proven
  working elsewhere in this codebase (`ui/spotlight.tsx`, built during the Hero work): make the
  spring itself the value being read from (`useSpring(0, config)`) and call `.set()` on it
  directly in the mouse handler, rather than following a separate source value. Confirmed via
  bundle inspection that the built output matches this working pattern exactly.

**Verification note, flagged transparently**: this session's in-browser tool reports
`document.hidden = true` / `visibilityState: "hidden"` for its controlled tab regardless of
`document.hasFocus()` — confirmed directly by queuing a `requestAnimationFrame` counter that
stayed at `0` after 2+ real seconds. Browsers freeze rAF-driven work on hidden pages, so no
spring-based animation (this card's tilt, and — retroactively explaining an earlier session's
"black screenshot after scroll" issue with the Spline hero — anything else animation-driven) can
be observed completing inside this tool, independent of whether the underlying code is correct.
Given that hard constraint, this feature was verified everything short of watching the spring
settle: real mouse-move events reach the handler with correct coordinates (confirmed via
`__reactProps$`-based direct inspection), the compiled production bundle contains the exact
proven-working spring pattern (grepped the minified output), course titles/images render
correctly for both a real uploaded image and a genuinely-created no-image test course (confirmed
the placeholder SVG renders, then deleted the test course), the button reads "Enroll Now" and
opens the correct `wa.me` URL logged out, reads "View Course" and navigates to the correct course
page logged in (tested both live, not just by code inspection), and the grid doesn't overflow at
a 375px mobile viewport. Frontend lints and builds clean.

**Follow-up same day — whole card clickable**: only the arrow icon and the bottom action button
navigated anywhere; clicking the image, title, or empty card padding did nothing. Fixed by adding
an `onCardClick` prop to `CourseTiltCard` (mirrors the existing `onActionClick` prop rather than
having the presentational `ui/3d-card.tsx` component import `react-router` itself), wired to
`navigate('/courses/:id')` from `CourseCard.tsx` — the same destination the arrow's `href` already
pointed to. The outer `motion.div` got `onClick={onCardClick}`, `cursor-pointer`, `role="link"` +
`tabIndex={0}` + an Enter/Space `onKeyDown` handler (this project's brief calls out keyboard nav
as a requirement, so a newly-clickable card got the same treatment as any other interactive
element), a `whileHover={{ scale: 1.02 }}` lift, and a brightening hover state on the image's dark
gradient overlay (`group-hover:from-black/10 group-hover:to-black/50`) as the "whole card is
clickable" affordance. The bottom button's and arrow icon's own `onClick` handlers got
`e.stopPropagation()` so they fire their own action (WhatsApp / navigate) without also triggering
the card's own click underneath them.

Verified in-browser, all via dispatched click events against the live DOM (checking the actual
observable side effect — `location.pathname` after a client-side route push, or the captured
`window.open` call — rather than just that a handler ran): clicking the course image, the title
text, and the card's own empty-padding element (`role="link"`) each pushed the correct
`/courses/:id` route. Logged out, clicking the bottom button opened the correct `wa.me` URL with
zero `history.pushState` calls (no double-navigation). Clicking the arrow icon caused zero
`history.pushState` calls (the card's own click never fired underneath it). Frontend lints and
builds clean.

## Decision — 2026-08-11: database hosting — external managed Postgres, not MySQL

Owner checked hPanel → Databases on the actual Hostinger account: only MySQL/MariaDB is offered,
confirming Postgres isn't available on this shared Node.js hosting plan (VPS-only on Hostinger).
Two options were on the table — port the backend to MySQL, or keep Postgres hosted externally
(Neon/Supabase/Railway) and just point `DATABASE_URL` at it, since Hostinger only runs the Node
process either way.

Assessed the actual rework cost of a MySQL port before recommending, rather than guessing: this
codebase has no ORM (no Prisma/Drizzle/Sequelize — confirmed via `backend/package.json`, `pg` is
the only DB dependency), so there's no dialect-abstraction layer to lean on. Every one of the 14
migrations uses `UUID PRIMARY KEY DEFAULT gen_random_uuid()` (no MySQL equivalent — would need
`CHAR(36)` + app-generated UUIDs across every table and FK), all 8 repository files
(`backend/src/services/*.repository.ts`) use `RETURNING` (no MySQL equivalent — every write
needs rewriting as write-then-separate-`SELECT`), `lessonProgress.repository.ts` and the seed
script use `ON CONFLICT ... DO UPDATE` (MySQL's `ON DUPLICATE KEY UPDATE` is different syntax),
`lessons` has a Postgres `CHECK` constraint, and every query uses `pg`'s native `$1`/`$2`
placeholder style (`mysql2` uses `?`). A MySQL port would be a manual rewrite of the schema and
every query, not a config change — decided against it on that basis, this close to launch.

**Decision: keep Postgres, hosted externally on Neon** (owner is setting up the free-tier
project). What this took on the code side:
- `backend/src/db/pool.ts`: SSL was previously unconfigured entirely — fine for local dev's
  trust-auth Postgres (no TLS listener at all), but would silently attempt a plaintext connection
  to a remote host that requires TLS. Now checks `DATABASE_URL`'s hostname: `localhost`/
  `127.0.0.1` connects without SSL (unchanged local dev behavior — confirmed still connects via a
  direct smoke-test query against the local dev DB after the change), anything else forces
  `ssl: { rejectUnauthorized: true }` — full certificate validation against Node's trusted CA
  store, appropriate since Neon/Supabase both use publicly-trusted certs rather than self-signed
  ones, so no custom CA bundle is needed. This enforces a verified TLS connection to any remote
  host even if a pasted connection string is ever missing `?sslmode=require`, rather than relying
  solely on that query parameter being present (`pg`'s own connection-string parser does honor
  `sslmode=require` automatically, but that's a weaker guarantee than enforcing it in code, and
  `sslmode=require` alone doesn't validate the certificate the way `rejectUnauthorized: true`
  does).
- No schema, migration, or repository changes — the owner was explicit about this, and there was
  no reason to touch Postgres-native code once MySQL was ruled out.
- `DEPLOYMENT.md`'s Database section rewritten with the decision, the reasoning above, and exact
  step-by-step Neon setup instructions (also covers Supabase as an equivalent alternative,
  including the direct-vs-pooler connection string distinction for running migrations).
  `.env.example`'s `DATABASE_URL` comment updated to point at the same guidance.

**Follow-up same day — migration completed, local dev now points at Neon, and a real deploy bug
caught along the way**: owner created the Neon project, ran migrations against it, and pasted the
connection string into local `.env`. Along the way, the **pooled** Neon connection string
(`-pooler` hostname) threw `relation does not exist` errors immediately after the migration ran,
while the **direct** connection string queried the newly-migrated schema correctly right away — a
known class of PgBouncer/transaction-pooling quirk around schema-catalog visibility right after
DDL. `DEPLOYMENT.md`'s Database section got a new subsection on this: recommends the **direct**
connection string for this backend in production too, not just for one-off migration/seed runs —
`backend/src/db/pool.ts` opens one small, long-lived `pg.Pool` (default max 10) for the life of
the Node process, which looks nothing like the bursty short-lived-connection pattern Neon's pooled
endpoint is designed for, and layering an app-level pool on top of a pooler-level pool is
redundant for that shape of workload (this incident being a concrete example of the kind of
inconsistency that redundancy can introduce).

Restarted the backend dev server against the new (direct) Neon `DATABASE_URL` and verified
end-to-end in-browser, not just via a direct query: logged in, the home page and student dashboard
both show the real 4 courses (cross-checked against a direct `SELECT count(*) FROM courses` on
Neon), opened the 12-lesson "Ai Character Video Generation Mater Course," and opened Lesson 1 —
player loaded with the correct duration, watermark, and speed controls, and the network log
confirmed the token-gated `/video-session` endpoint (which requires a live DB lookup) returned
`200`. Local Postgres is no longer used for this project's dev environment; the manual backup the
owner took beforehand (`aigate_lms_dev_backup.sql`, via their own `pg_dump`, not run by Claude
Code) remains as a snapshot of the pre-migration local data.

**A real deploy-time bug found while answering the owner's Hostinger setup questions**: the
already-built `.github/workflows/deploy.yml` only ever ships `backend/dist`, `package.json`,
`package-lock.json`, and `migrations/` to the server (not `backend/src`), and installs production
deps with `npm ci --omit=dev` (excluding `tsx`, a devDependency) — but its post-deploy SSH step
was calling `npm run db:migrate`, which is `tsx src/db/migrate.ts`. That would have failed on the
very first real deploy: no `tsx` binary, no `src/` directory, both missing on the server by
design. Added `db:migrate:prod` (`node dist/db/migrate.js`) and `db:seed:prod`
(`node dist/db/seed.js`) to `backend/package.json` as compiled-JS equivalents — confirmed
`dist/db/migrate.js`'s relative path math to `migrations/` still resolves correctly from its
post-build location (verified by actually running `npm run db:migrate:prod` locally, not just by
reasoning about the path), and updated `deploy.yml` to call `db:migrate:prod` instead. Left the
original `tsx`-based `db:migrate`/`db:seed` untouched — they're what local dev and the Neon setup
steps above actually use, and forcing a build before every local migration would have been a
regression in dev ergonomics for no reason.

## Decision — 2026-08-11: deploy method switched to hPanel's git-based "Deploy Web App"

Owner clarified they're not using the GitHub Actions SSH/rsync pipeline built in Phase 8 at all —
Hostinger hPanel has its own "Deploy Web App" feature that connects directly to this GitHub repo,
clones the full monorepo on the server, and runs owner-configured build/start commands. That's a
meaningfully different shape than the rsync pipeline (which shipped a pre-built `dist/` artifact,
never the source tree), so the Phase 8 answers didn't carry over as-is — worked out fresh values
by actually checking the repo rather than assuming the two deploy models are interchangeable:

- **Root directory**: `backend` — confirmed safe to build standalone from this subfolder alone
  (`backend/package.json` has plain semver deps, no workspace-protocol references; its
  `tsconfig.json`/`eslint.config.js` don't `extend` anything outside the folder).
- **Build command**: `npm install && npm run build` — `npm install`, not `npm ci`, because (found
  by checking, not assuming) `backend/package-lock.json` doesn't exist; only one lockfile exists,
  at the repo root, covering the whole workspace. `npm ci` would fail for lack of a lockfile in
  this directory.
- **Start command**: `npm start` → `node dist/server.js`.
- **Frontend**: confirmed again (same conclusion as always, re-verified against `app.ts`, which
  only serves `/uploads`) — deploys as a fully separate app/static site, not through the backend.

**A real, previously-undetected bug surfaced by comparing the two deploy models**: the (now
removed) rsync pipeline's artifact-upload step listed `backend/package-lock.json` as a file to
ship to the server — a file that, per the check above, doesn't actually exist. `actions/
upload-artifact`'s default `if-no-files-found: warn` behavior means this would have silently
skipped that file rather than failing the CI run, and the server-side `npm ci --omit=dev` step
would have then failed for lack of a lockfile on the very first real deploy. Moot now that the
rsync pipeline is removed, but a good example of why "compare the two models" surfaced a real gap
neither model's own review had caught on its own.

**Flagged, not yet resolved — worth the owner's attention**: this git-clone deploy model raises a
data-durability question the rsync model didn't have. The rsync pipeline explicitly excluded
`uploads/` (student-uploaded lesson images/PDFs, stored on local disk, never in git) from its
`--delete` sync specifically to protect it across redeploys. Whether hPanel's Deploy Web App does
an in-place `git pull` (uploads/ survives, untouched) or a fresh clone into a new directory each
time (uploads/ would be silently wiped on every redeploy) isn't something Claude Code can check —
no access to hPanel. Documented as a `⚠️` warning in `DEPLOYMENT.md` section 1 with a concrete way
to test it (deploy, SSH in, drop a test file under `uploads/`, redeploy, check if it survived)
rather than left as a silent assumption either way.

**Removed** the SSH/rsync `deploy` job from `.github/workflows/deploy.yml` (renamed to `ci.yml`,
keeping only the `build-and-test` job — lint/audit/build on every push and PR, still useful as a
plain correctness check) rather than leaving it dormant, since the owner isn't using it and an
unused deploy job sitting in the repo would only invite future confusion (e.g. someone adding the
old `HOSTINGER_SSH_HOST` secret and accidentally triggering two different deploy mechanisms at
once). `DEPLOYMENT.md` rewritten around the hPanel git-clone model as the actual deployment
method — the old GitHub-secrets/GitHub-variables setup section is gone entirely, since none of it
applies anymore; the Neon/pooled-vs-direct/SSL content from the Decision entry above carried over
unchanged, since that part is deploy-method-agnostic.

**Follow-up same day — fixed the real "tsc: command not found" build failure, and corrected a
first attempt that didn't actually work**: Hostinger's Build command field for this deploy method
turned out to be a dropdown (`None` / `npm run build` only, no custom string), and its implicit
install step runs with `NODE_ENV=production` — npm's own default there omits devDependencies
(`typescript` included), so `tsc -p tsconfig.json` failed outright on the real host.

Owner's proposed fix was a `backend/.npmrc` with `include=dev`. Implemented it, then verified it
before declaring it done (per this session's practice of not trusting an approach just because it
sounds right) — and it doesn't work: npm workspaces silently ignores a workspace member's own
`.npmrc` (`npm warn config ignoring workspace config at .../backend/.npmrc`), confirmed by
actually running `NODE_ENV=production npm install` from `backend/` with that file in place and
watching `tsc` still fail to install. Root-caused with an isolated fixture (a throwaway
root+member workspace pair in the scratchpad dir, not the real repo) to confirm the general rule
before touching the real repo again: a **root-level** `.npmrc` is honored for the whole workspace
tree, including a member install run with that member's folder as cwd (exactly Hostinger's
`Root directory: backend` setup) — a per-member one is not, ever, in npm workspaces.

Moved the fix to a root `.npmrc` (`include=dev`), deleted the non-functional `backend/.npmrc`.
Verified for real against the actual repo, not just the fixture: `NODE_ENV=production npm install`
from `backend/` now installs `typescript`/`tsx` with no "ignoring workspace config" warning,
`NODE_ENV=production npm run build` succeeds, and `NODE_ENV=production npm start` boots and
answers `/api/health` — i.e., actually reproduced Hostinger's exact failure condition locally and
confirmed the fix resolves it, rather than reasoning about it abstractly. Also confirmed normal
local dev is unaffected: a plain `npm install` from the repo root (no `NODE_ENV` override, how
local dev always runs) installs the identical package set as before — this doesn't change dev
behavior at all, since dev never sets `NODE_ENV=production` in the first place. Lint and both
builds clean afterward.

One incident during this: an intermediate test step moved `backend/node_modules` aside into
`/tmp` (should have used the session scratchpad directory instead, per this environment's own
convention) to test a clean production-mode install — the move silently didn't persist, briefly
leaving `backend/` with no `node_modules` at all. Recovered immediately with a plain `npm install`
from the repo root (the normal npm-workspaces install command, and now confirmed harmless/
idempotent regardless of the new root `.npmrc`) — no lost work, but worth naming so it's not a
mystery if it comes up again: temp files for destructive experiments belong in the scratchpad, not
`/tmp`, specifically because `/tmp` isn't guaranteed to persist in this environment.

## Incident — 2026-08-11: production 503s, `ERR_MODULE_NOT_FOUND: express` — root cause and fix

First real live-deployment attempt on Hostinger crashed in a restart loop:
`Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express' imported from .../dist/app.js`.
Owner diagnosed the root cause correctly: Hostinger's runtime only receives the configured
Output directory (`dist/`) — it does **not** carry `node_modules/` along with it — so a plain
`tsc` compile (which still `import`s dependencies from `node_modules` at runtime) was guaranteed
to crash the instant any route touched an imported package.

Owner's proposed fix: bundle with esbuild so `dist/` is fully self-contained. Implemented it, but
this took two more real, empirically-caught fixes before it actually worked — bundling
successfully (exit 0) was not proof it worked, same lesson as the `.npmrc` incident earlier this
session:

1. **Checked for native/binary dependencies first**, since those can't be bundled — found the
   `.node` binary files across all of `node_modules` and confirmed none belong to any of
   backend's 12 real dependencies (`bcryptjs` was deliberately chosen over `bcrypt` earlier this
   project specifically to avoid this; `pg`'s native addon is a separate opt-in package never
   installed here). Nothing needed to stay external.
2. **First bundle attempt (`--format=esm`) crashed when actually run**: `Dynamic require of
   "tty" is not supported`, from `debug` (pulled in transitively via Express/body-parser) doing a
   dynamic `require()` that esbuild's CJS→ESM interop shim can't support — a known class of
   esbuild+Express issue. Fixed by switching to `--format=cjs` with `.cjs` output filenames
   (Node always treats `.cjs` as CommonJS regardless of `"type": "module"`, so the source stays
   ES modules — dev/`tsx` completely unaffected, only the bundled *output* format changed).
3. **That fix broke something else**, caught by esbuild's own warning, not a crash this time:
   `"import.meta" is not available with the "cjs" output format and will be empty` for three
   files that compute their own directory via `fileURLToPath(import.meta.url)` —
   `config/env.ts`, `db/migrate.ts`, and **`middleware/upload.ts`** (the lesson image/PDF
   upload storage path — a real runtime bug waiting to happen, not just noise, since these are
   computed at module-load time). Fixed with an esbuild `--define`/`--banner` pair substituting
   every `import.meta.url` with a CJS-native equivalent derived from each bundled file's own
   `__filename` — correct per-file regardless of bundling depth, unlike a hardcoded relative
   path would have been.

**Verified for real** — copied `dist/`'s contents into a directory with zero `node_modules`
anywhere in its parent chain (replicating Hostinger's actual runtime shape) and ran
`node server.cjs` with production-style env vars: it started and served real working requests
against Neon (`/api/health`, `/api/courses` returning real data, a JWT-protected route correctly
401ing on a garbage token). Separately verified `db/migrate.cjs` (read and skip-applied all 14
real migrations against Neon) and `db/seed.cjs` (clean skip-if-seeded run) in the *other* real
layout that applies to them specifically — SSH access lands in the full git clone with
`migrations/` sitting next to `dist/`, a different shape than the app-runner's dist-only
isolation, and both needed checking since they're invoked differently. Also added `esbuild` as a
real `backend` devDependency — it was only ever present transitively (via Vite) before, too
fragile to depend on for a build step this critical.

**Owner action needed, again — this is the second time this exact field has had to change**:
Hostinger's **Entry file** field needs to be `dist/server.cjs`, not `dist/server.js` — the
compiled output filename itself changed as part of this fix (`.cjs`, forced by the CJS-format
requirement above). `DEPLOYMENT.md` section 1 has the full current values.

Local dev (`npm run dev:backend`, `tsx watch` against source, never touches the bundled output)
confirmed unaffected throughout — lint and both workspace builds clean.

**Backend is live**: `https://palevioletred-chinchilla-612281.hostingersite.com`, confirmed
working by the owner (`/api/courses` returns real data). First half of Phase 8's actual live
deployment — frontend deployment is next.

## Decision — 2026-08-11: frontend deploy values, now that the backend is live

With a confirmed working backend URL in hand, gave the owner exact frontend deploy values rather
than the placeholder ones `DEPLOYMENT.md` had before:

- `VITE_API_BASE_URL=https://palevioletred-chinchilla-612281.hostingersite.com/api` — checked
  `apiClient.ts` directly for the exact expected shape rather than guessing: it appends nothing
  to this value and its own fallback already ends in `/api`, so the deployed value needs the
  suffix too.
- `VITE_RECAPTCHA_SITE_KEY` — the owner's real reCAPTCHA v3 **site** key (public, safe to ship in
  the bundle, pairs with the backend's already-configured secret key). Left unset, it degrades to
  a dev placeholder token — fine for smoke-testing the deploy, not for real launch.
- `VITE_WHATSAPP_NUMBER=94711019770` — unchanged, matches the backend's existing value.
- Confirmed **Root directory: `frontend`**, **Build command: `npm run build`** (not
  `npm install && npm run build` as the owner assumed — same dropdown constraint as the backend,
  already documented, just re-confirmed here since the two are easy to mix up), output
  `frontend/dist`.

**Flagged, not yet actioned — owner needs to set this once the frontend's final URL is known**:
the backend's `CORS_ORIGIN` (`backend/src/config/env.ts` → `cors({ origin: env.corsOrigin,
credentials: true })`, a single-origin string, not a list) is still whatever was set when the
backend app was created — almost certainly not the frontend's real deployed domain yet. Until
it's updated on Hostinger's backend env vars to match, the deployed frontend's requests will be
blocked by the browser's CORS policy even though the backend itself is reachable and healthy.

## Fix — 2026-08-11: mobile nav menu, video watermark text

Two live-site issues: the header had no mobile navigation at all (the nav links were `hidden
sm:flex`, only ever shown at desktop widths, no fallback), and the lesson video player's
watermark showed the logged-in student's email — the owner wanted a fixed `aigateacademy.com`
string instead, since the site is going out to real students now.

**Mobile nav** (`Header.tsx`): added a hamburger toggle (`sm:hidden`, SVG hamburger/X swap driven
by local `mobileOpen` state) and a dropdown panel below the header bar containing the same
conditional links as the desktop nav (Home, Dashboard/Master Prompt Collection/Admin gated on
`user`/role exactly like desktop already does, Contact) plus the profile link and Login/Log out —
previously only visible via `hidden ... sm:inline` on desktop. Every link closes the menu on
click (`onClick={closeMobileMenu}`), including the logout button. Verified in-browser at both
375px and 414px, logged out and logged in as admin: hamburger appears only below the `sm`
breakpoint (desktop nav confirmed `display: none` there), opens with the exact expected link set
per auth state, a link click both navigates (confirmed via `location.pathname`) and auto-closes
the menu, and the X-icon toggle closes it independently of a link click.

**Watermark text**: `LessonPlayerPage.tsx` passed `watermarkLabel={user?.email ?? ''}` to
`VideoPlayer` — changed to the static string `"aigateacademy.com"`. `user` became unused in that
file as a result (it was only ever read for this one prop) — removed the now-dead
`useAuth`/`user` destructure rather than leaving an unused import. `VideoPlayer.tsx` itself
(positioning, opacity, the periodic drift animation) untouched, exactly as asked — only the text
content changed. Verified in-browser: opened a real lesson, confirmed the watermark renders
`aigateacademy.com` instead of the admin's email.

Frontend lints and builds clean.

## Open questions — status

1. **Hostinger plan type** — Shared hosting plan with the Node.js hosting feature (hPanel
   "Setup Node.js App"). Deployment (Phase 8) targets this, not a VPS. Database hosting is
   external (Neon) since this plan only offers MySQL, not Postgres — see the Decision entry
   above.
2. ~~**Tutor LMS version**~~ — Moot. Courses no longer touch WordPress at all (see the
   architecture-change note above).
3. **"Master Prompt Collection"** — Not yet decided by owner. Building as its own
   placeholder content model (title, description, list of items) for now; will revisit
   before Phase 5 admin UI is finalized.
4. ~~**Logo / brand colors**~~ — Resolved 2026-08-10. Logo lives at
   `frontend/src/assets/brand/logo.png`; brand green (`#02490F`) and accent gold (`#C8AF04`)
   were sampled directly from it — see the Rebrand entry above.
5. **WhatsApp number** — `+94711019770`. Stored as `WHATSAPP_NUMBER` in `.env.example`
   (root) — used for the logged-out "Enroll Now" redirect (Phase 6).
6. **Contact email** — `aigateacademy@gmail.com`. Added 2026-08-10 to the Contact page and
   footer — see the Rebrand entry above.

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
      Course/category CRUD originally went through a WordPress companion plugin here —
      **superseded**, see the architecture-change note above; they're Postgres-native now.
- [x] **Phase 3 — Frontend core.** Router + layout shell (sticky header with auth-aware
      nav, footer). `AuthContext`/`useAuth`: access token kept in memory only (never
      localStorage) with the httpOnly refresh cookie silently restoring the session on
      page load. Home page: hero, course grid wired to `GET /api/courses` (loading
      skeleton / error state / empty state — verified all three in-browser), placeholder
      testimonials (flagged for replacement before launch). Login page: email/password,
      honeypot field, reCAPTCHA v3 hook that degrades to a dev placeholder token when
      `VITE_RECAPTCHA_SITE_KEY` is unset, mirroring the backend's dev bypass. Contact
      page: WhatsApp link only — no fake contact form, since there's no backend endpoint
      for one. Pulled the "Enroll Now" -> WhatsApp redirect forward from Phase 6 onto the
      course card CTA itself, since a dead button on the course grid would look broken;
      Phase 6 now only needs the floating chat button. Fixed a Phase 2 bug caught while
      building this: `/api/courses` and `/api/categories` list reads required auth, which
      contradicts CLAUDE.md section 3 (the Home page course grid must be visible to
      logged-out visitors — that's the whole reason the WhatsApp redirect exists). Split
      into public `listPublic` (published only) and admin-only `listAdmin` (all statuses,
      for Phase 5) — this split survived the later move off WordPress unchanged. Full flow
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
      tokens (401), not just the happy path. One course = one YouTube video (admin pastes
      the ID in manually — `courses.video_id` column, originally WP post meta, now a plain
      column after the architecture change above). `video_id` is stripped from every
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
      stat cards (users/courses/announcements/pricing counts). Full CRUD UI for Users (role
      assignment, self-delete disabled), Announcements, Pricing Packages (cents ⇄
      display-currency conversion verified round-trips correctly through the edit form),
      Master Prompt Collection, Categories, and Courses (title/description/status/category
      checkboxes/YouTube video ID). All six verified end-to-end in-browser: created a user
      and an announcement through the admin UI and confirmed the announcement appeared on
      the student dashboard immediately; confirmed the seeded "All-in-One Package" renders
      with the exact strikethrough/discount/badge from CLAUDE.md section 4. (Courses/
      Categories originally had a WordPress-unreachable degraded state here — moot after
      the architecture change; see that note above.)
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
      **Superseded 2026-08-11** — see the "Decision" entry above: the owner is deploying via
      Hostinger hPanel's own git-based "Deploy Web App" feature instead of the GitHub Actions
      SSH/rsync pipeline this entry describes. That pipeline's deploy job was removed
      (`.github/workflows/deploy.yml` → `ci.yml`, build/lint/audit checks only now); the
      description below is left as a record of what was originally built, not current status —
      `DEPLOYMENT.md` has the real setup steps.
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
      their actual current releases rather than guessed. No WordPress env vars are
      needed here after the architecture change above — deployment is just the Node
      backend + Postgres.
      **What's NOT done, and can't be by Claude Code**: an actual live deployment.
      That needs real Hostinger SSH credentials, a provisioned database, and GitHub
      repo secrets/variables that only the owner can create — see `DEPLOYMENT.md` for
      the exact one-time setup steps. Once those exist, the next push to `main`
      deploys and smoke-tests automatically; no further action needed from Claude
      Code at that point.

## Owner action items

Everything Claude Code can do without credentials or decisions only the owner can make is
done. What's left, in rough priority order:

1. **Hostinger hPanel "Deploy Web App" setup** (backend + frontend, two separate apps) — see
   `DEPLOYMENT.md` for the exact root directory/build/start commands and env vars for each, plus
   the Neon Postgres project (migrated and verified working, see the Decision entries above) and
   the still-open `uploads/` persistence question flagged there. No GitHub secrets/variables step
   needed — this deploy method is configured entirely in hPanel, not through GitHub Actions.
2. **Confirm the Master Prompt Collection's real content shape** (open question #3) — currently
   a generic title/content/category placeholder model.
3. **Rotate the WordPress admin password** (flagged in `README-START-HERE.md` step 6) if not
   already done — it was shared in chat prior to this project starting. Still worth doing even
   though the app no longer connects to WordPress, since it was shared as a live credential.
4. Once courses exist with real content, revisit whether a genuine public course-landing page
   is still needed (see the Phase 4 entry above — `GET /api/courses/:id` is admin-oriented for
   now) and replace the placeholder testimonials on the Home page before launch.
5. The pre-existing `courses.thumbnail` column (dead since before this session — never set by
   any API path) is still in the schema, now sitting alongside the new, actually-used
   `courses.featured_image` column. Harmless, but worth a cleanup migration to drop it whenever
   convenient.

## Notes for next session

- Backend DB choice: PostgreSQL (per `.env.example` `DATABASE_URL`) — decided in Phase 1
  scaffold since data shape (users, sessions, pricing packages, announcements) is
  relational. As of the 2026-08-10 architecture change, courses/categories live there too —
  there is no external content store anymore.
- Local dev Postgres: created a `aigate_lms_dev` database via the Homebrew
  `postgresql@16` service already running on this machine to test every phase end-to-end
  (login, single-session invalidation, all CRUD routes, admin UI, rate limiting, and the
  course/category refactor). `.env` (gitignored) points at it with placeholder-strength
  secrets — fine for local dev, must be replaced with real secrets per `DEPLOYMENT.md`
  before any real deployment.
