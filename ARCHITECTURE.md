# Architecture

## Overview

```
Browser (React SPA)  --/api, cookie-->  FastAPI  -->  SQLAlchemy  -->  SQLite (dev) / PostgreSQL
  Vite dev server                         |-- services (business rules)
  proxies /api in dev                     `-- storage/resources (uploaded files)
```

- **Frontend** (`frontend/`): React 19, TypeScript, Vite, Tailwind 4, React Router, TanStack Query, React Hook Form with Zod, Recharts.
- **Backend** (`backend/`): FastAPI, Pydantic v2, SQLAlchemy 2 (typed `Mapped` models), Alembic.
- **One origin.** The dev server proxies `/api`; in production a reverse proxy does the same. The session cookie therefore never crosses sites.

## Backend layers

| Layer | Folder | Job |
|---|---|---|
| Routes | `app/api/routes/` | `auth`, `learning` (learner), `trainer`, `admin`. Thin: parse, authorise, call services. |
| Services | `app/services/` | Business rules: progress and completion (`progress.py`), grading (`assessment.py`), exercises (`exercises.py`), the formula engine (`excel.py`), analytics, presenters. |
| Schemas | `app/schemas/` | Pydantic input validation, including lesson block validation. |
| Models | `app/models/` | 21 tables. |
| Core | `app/core/` | Settings, security (Argon2, JWT, login limiter), error format, role dependencies. |

## Security model

- **Roles are enforced on the server.** `CurrentUser`, `Staff` (trainer or admin) and `Admin` are FastAPI dependencies. A trainer can only reach courses they own (`assert_manage`). The UI hides links, but that is convenience, not protection.
- **Sessions:** JWT in an HttpOnly, SameSite=Lax cookie. The `active` flag is checked on every request, so deactivating a user ends their session at once.
- **CSRF:** non-GET requests need `X-Requested-With: XMLHttpRequest`, which cross-site forms cannot send. CORS is limited to configured origins.
- **Passwords:** Argon2 hashes only; 10-character minimum with a letter and a digit. Login failures are rate-limited (5 per 15 minutes per IP and email) and return one generic message.
- **No answer leakage:** quiz GET responses omit `is_correct` and explanations until an attempt is marked; Excel exercises are sent without their expected-answer checks.
- **No `eval`.** Formulas are tokenised and parsed by a small recursive-descent engine with a function allow-list, a 500-character cap, a grid limit, circular-reference detection and errors as values (`#DIV/0!`, `#REF!` and so on). The Python engine (`app/services/excel.py`) is authoritative; `frontend/src/lib/formula.ts` is a mirror for instant feedback, and both are tested.
- **Lesson content is data, not HTML.** Blocks are typed JSON, validated on write and rendered as React text, so stored content cannot inject script. URLs must be `https://` (or site-relative).
- **Uploads:** extension allow-list, size cap, random storage names, content type derived from the extension, `nosniff`, downloads only for users with access to the lesson.
- **CSV export** prefixes risky cells (`= + - @`) with `'` to prevent spreadsheet formula injection.
- **Audit log** records user, course, category and settings changes.

## Learning rules (the important invariants)

- Progress % = (required lessons completed + final assessments passed) / (required lessons + final assessments).
- A lesson with exercises cannot be completed until each has a passing submission (the server returns 409).
- A course completes, and a certificate (`ACAD-XXXXXXXXXX`) is issued once, when all required lessons are done and every final assessment is passed.
- Assessments are marked only on the server. Multiple-answer questions are all-or-nothing. Editing a quiz bumps its version; past attempts keep the version they were marked against.
- Unpublishing hides a course from the catalogue but keeps learner records.

## Key decisions

| Decision | Why |
|---|---|
| React + Vite + FastAPI instead of the PRD's suggested Next.js + Supabase | The build brief mandated this stack; the PRD allows it as an alternative. |
| SQLite for development | PostgreSQL was not available locally. Models stay portable. Untested on PostgreSQL. |
| Roles as a constrained column | Three fixed roles; fewer joins, checked in one place. |
| Lesson content as validated JSON blocks | Safe by construction, easy to render and edit, no rich-text HTML to sanitise. |
| Word, PowerPoint and Teams practice as ordering and checklist exercises | Faithful simulation of those apps was out of scope. Only Excel has a real engine. |
| Cookie auth, no refresh tokens | Simpler and safer in a browser; 8-hour sessions. |
| Synchronous SQLAlchemy | Simple and reliable at this scale. |
