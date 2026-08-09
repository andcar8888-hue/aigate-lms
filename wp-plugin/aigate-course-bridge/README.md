# AiGate Course Bridge (WP plugin)

Tutor LMS Free does not expose course/category **write** access over REST — reads-only at
best, per CLAUDE.md section 4.3. This plugin adds the missing endpoints under the `aigate/v1`
REST namespace so the Node backend can do full course/category CRUD.

## Install (owner does this — do not have Claude Code log into wp-admin)

1. Zip this folder (`aigate-course-bridge/`).
2. wp-admin -> Plugins -> Add New -> Upload Plugin -> select the zip -> Install -> Activate.
3. Create a WP Application Password for an **administrator** account:
   Users -> Profile -> Application Passwords -> name it e.g. `aigate-backend` -> Add.
   Copy the generated password immediately (shown once).
4. Put that value in the backend's `.env` as `WP_APP_PASSWORD`, with the admin's username as
   `WP_APP_USER`.

## Endpoints (all require the Application Password, admin `manage_options` capability)

| Method | Path                        | Purpose                    |
|--------|-----------------------------|-----------------------------|
| GET    | `/wp-json/aigate/v1/courses`         | List all courses (any status) |
| POST   | `/wp-json/aigate/v1/courses`         | Create a course             |
| GET    | `/wp-json/aigate/v1/courses/{id}`    | Get one course              |
| PUT    | `/wp-json/aigate/v1/courses/{id}`    | Update a course             |
| DELETE | `/wp-json/aigate/v1/courses/{id}`    | Trash a course              |
| GET    | `/wp-json/aigate/v1/categories`      | List course categories      |
| POST   | `/wp-json/aigate/v1/categories`      | Create a category           |
| PUT    | `/wp-json/aigate/v1/categories/{id}` | Rename a category           |
| DELETE | `/wp-json/aigate/v1/categories/{id}` | Delete a category           |

Course body: `{ "title": string, "content"?: string, "status"?: "draft" | "publish", "categoryIds"?: number[], "videoId"?: string }`
Category body: `{ "name": string }`

`videoId` is the YouTube video ID for the course player (Phase 4) — stored as post meta
(`_aigate_youtube_id`), set via the admin course form. One course = one video for now; this
plugin doesn't read Tutor's own lesson/curriculum structure.
