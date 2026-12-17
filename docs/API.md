# API reference

The authoritative, always-current reference is the interactive OpenAPI page at **http://127.0.0.1:8000/api/docs** (raw schema: `/api/openapi.json`) while the backend is running. This file is a generated route index plus the conventions that apply to every route.

## Conventions

- **Auth:** `POST /api/auth/login` sets an HttpOnly `academy_session` cookie (JWT, 8 hours). No token is exposed to JavaScript.
- **CSRF:** every non-GET request must send `X-Requested-With: XMLHttpRequest`. A cross-site form cannot set that header, so the server rejects such requests with 403.
- **Roles:** `learner`, `trainer`, `admin`. `/api/trainer/*` accepts trainers and admins (a trainer only reaches their own courses); `/api/admin/*` is admin only. Every request is checked on the server.
- **Errors:** always `{"error": {"code": "...", "message": "...", "details": [{"field": "...", "message": "..."}] | null}}` with status 401, 403, 404, 409, 413, 415, 422 or 429.
- **Rate limit:** 5 failed sign-ins per IP and email within 15 minutes returns 429 (in-memory, per process).
- **Lists:** admin lists accept `?page=&page_size=` and return `{items, total, page, page_size}`.

## Routes

| Method | Path | Router |
|---|---|---|
| GET | `/api/admin/audit` | admin |
| GET | `/api/admin/categories` | admin |
| POST | `/api/admin/categories` | admin |
| DELETE | `/api/admin/categories/{cat_id}` | admin |
| PUT | `/api/admin/categories/{cat_id}` | admin |
| GET | `/api/admin/courses` | admin |
| POST | `/api/admin/courses/{course_id}/status` | admin |
| GET | `/api/admin/settings` | admin |
| PUT | `/api/admin/settings` | admin |
| GET | `/api/admin/stats` | admin |
| GET | `/api/admin/users` | admin |
| POST | `/api/admin/users` | admin |
| PATCH | `/api/admin/users/{user_id}` | admin |
| POST | `/api/admin/users/{user_id}/reset-password` | admin |
| POST | `/api/auth/change-password` | auth |
| POST | `/api/auth/login` | auth |
| POST | `/api/auth/logout` | auth |
| GET | `/api/auth/me` | auth |
| PATCH | `/api/auth/me` | auth |
| GET | `/api/attempts/{attempt_id}` | learning |
| GET | `/api/categories` | learning |
| GET | `/api/certificates/{cert_id}` | learning |
| GET | `/api/courses` | learning |
| GET | `/api/courses/{key}` | learning |
| POST | `/api/courses/{key}/enrol` | learning |
| GET | `/api/courses/{key}/progress` | learning |
| GET | `/api/exercises/{exercise_id}/submissions` | learning |
| POST | `/api/exercises/{exercise_id}/submissions` | learning |
| GET | `/api/lessons/{lesson_id}` | learning |
| POST | `/api/lessons/{lesson_id}/complete` | learning |
| POST | `/api/lessons/{lesson_id}/visit` | learning | Save 'where I am' so the learner can resume later. |
| GET | `/api/me/certificates` | learning |
| GET | `/api/me/dashboard` | learning |
| GET | `/api/me/enrolments` | learning |
| GET | `/api/me/results` | learning |
| GET | `/api/quizzes/{quiz_id}` | learning |
| GET | `/api/quizzes/{quiz_id}/attempts` | learning |
| POST | `/api/quizzes/{quiz_id}/attempts` | learning |
| GET | `/api/resources/{resource_id}/download` | learning |
| GET | `/api/health` | main |
| DELETE | `/api/trainer/assignments/{assignment_id}` | trainer |
| GET | `/api/trainer/courses` | trainer |
| POST | `/api/trainer/courses` | trainer |
| GET | `/api/trainer/courses/{course_id}` | trainer |
| PATCH | `/api/trainer/courses/{course_id}` | trainer |
| GET | `/api/trainer/courses/{course_id}/announcements` | trainer |
| POST | `/api/trainer/courses/{course_id}/announcements` | trainer |
| POST | `/api/trainer/courses/{course_id}/archive` | trainer |
| GET | `/api/trainer/courses/{course_id}/assignments` | trainer |
| POST | `/api/trainer/courses/{course_id}/assignments` | trainer |
| GET | `/api/trainer/courses/{course_id}/attempts` | trainer | Every assessment attempt on this course (newest first), for the trainer's results view. |
| POST | `/api/trainer/courses/{course_id}/modules` | trainer |
| POST | `/api/trainer/courses/{course_id}/publish` | trainer |
| POST | `/api/trainer/courses/{course_id}/quizzes` | trainer |
| GET | `/api/trainer/courses/{course_id}/report` | trainer |
| GET | `/api/trainer/courses/{course_id}/report.csv` | trainer |
| POST | `/api/trainer/courses/{course_id}/unpublish` | trainer |
| DELETE | `/api/trainer/exercises/{exercise_id}` | trainer |
| PUT | `/api/trainer/exercises/{exercise_id}` | trainer |
| GET | `/api/trainer/learners` | trainer |
| DELETE | `/api/trainer/lessons/{lesson_id}` | trainer |
| GET | `/api/trainer/lessons/{lesson_id}` | trainer |
| PATCH | `/api/trainer/lessons/{lesson_id}` | trainer |
| POST | `/api/trainer/lessons/{lesson_id}/exercises` | trainer |
| POST | `/api/trainer/lessons/{lesson_id}/move` | trainer |
| POST | `/api/trainer/lessons/{lesson_id}/resources/file` | trainer |
| POST | `/api/trainer/lessons/{lesson_id}/resources/link` | trainer |
| DELETE | `/api/trainer/modules/{module_id}` | trainer |
| PATCH | `/api/trainer/modules/{module_id}` | trainer |
| POST | `/api/trainer/modules/{module_id}/lessons` | trainer |
| POST | `/api/trainer/modules/{module_id}/move` | trainer |
| GET | `/api/trainer/overview` | trainer |
| DELETE | `/api/trainer/quizzes/{quiz_id}` | trainer |
| GET | `/api/trainer/quizzes/{quiz_id}` | trainer |
| PUT | `/api/trainer/quizzes/{quiz_id}` | trainer |
| DELETE | `/api/trainer/resources/{resource_id}` | trainer |
