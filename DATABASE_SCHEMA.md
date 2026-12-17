# Database schema

Generated from the SQLAlchemy models in `backend/app/models/` (21 tables). Primary keys are string UUIDs. Most tables also carry `created_at` and `updated_at`. SQLite is used in development; the models avoid SQLite-only features so PostgreSQL should work with the same Alembic migration (see INSTALLATION.md, PostgreSQL section; **not exercised in this build**, because PostgreSQL was not available).

Roles are a `users.role` string with a CHECK constraint (`learner`, `trainer`, `admin`) rather than a roles table. Three fixed roles do not need a join table, and every permission check lives in code (`app/core/deps.py`).


## `answer_options`

| Column | Type | Null | Notes |
|---|---|---|---|
| `question_id` | VARCHAR(36) | no | FK → `questions.id` (CASCADE), indexed |
| `text` | VARCHAR(400) | no |  |
| `is_correct` | BOOLEAN | no |  |
| `sort_order` | INTEGER | no |  |
| `id` | VARCHAR(36) | no | PK |

## `audit_logs`

| Column | Type | Null | Notes |
|---|---|---|---|
| `actor_id` | VARCHAR(36) | yes | FK → `users.id` (SET NULL), indexed |
| `action` | VARCHAR(60) | no | indexed |
| `target_type` | VARCHAR(40) | no |  |
| `target_id` | VARCHAR(36) | no |  |
| `detail` | JSON | no |  |
| `created_at` | DATETIME | no | indexed |
| `id` | VARCHAR(36) | no | PK |

## `certificates`

| Column | Type | Null | Notes |
|---|---|---|---|
| `user_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE), indexed |
| `course_id` | VARCHAR(36) | no | FK → `courses.id` (CASCADE) |
| `reference` | VARCHAR(24) | no | unique |
| `issued_at` | DATETIME | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `uq_certificate_user_course`: unique(user_id, course_id)

## `course_announcements`

| Column | Type | Null | Notes |
|---|---|---|---|
| `course_id` | VARCHAR(36) | no | FK → `courses.id` (CASCADE), indexed |
| `author_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE) |
| `title` | VARCHAR(160) | no |  |
| `body` | TEXT | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `course_categories`

| Column | Type | Null | Notes |
|---|---|---|---|
| `name` | VARCHAR(80) | no | unique |
| `description` | VARCHAR(300) | no |  |
| `app_key` | VARCHAR(20) | no |  |
| `sort_order` | INTEGER | no |  |
| `is_active` | BOOLEAN | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `course_modules`

| Column | Type | Null | Notes |
|---|---|---|---|
| `course_id` | VARCHAR(36) | no | FK → `courses.id` (CASCADE), indexed |
| `title` | VARCHAR(160) | no |  |
| `description` | VARCHAR(400) | no |  |
| `sort_order` | INTEGER | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `courses`

| Column | Type | Null | Notes |
|---|---|---|---|
| `slug` | VARCHAR(160) | no | unique, indexed |
| `title` | VARCHAR(160) | no |  |
| `summary` | VARCHAR(300) | no |  |
| `description` | TEXT | no |  |
| `level` | VARCHAR(20) | no |  |
| `status` | VARCHAR(20) | no |  |
| `category_id` | VARCHAR(36) | yes | FK → `course_categories.id` (SET NULL) |
| `owner_id` | VARCHAR(36) | no | FK → `users.id` (RESTRICT), indexed |
| `estimated_minutes` | INTEGER | no |  |
| `objectives` | JSON | no |  |
| `prerequisites` | TEXT | no |  |
| `published_at` | DATETIME | yes |  |
| `reviewed_at` | DATETIME | yes |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `ck_courses_status`: check status in ('draft','published','archived'); `ck_courses_level`: check level in ('beginner','intermediate','advanced')

## `enrolments`

| Column | Type | Null | Notes |
|---|---|---|---|
| `user_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE), indexed |
| `course_id` | VARCHAR(36) | no | FK → `courses.id` (CASCADE), indexed |
| `status` | VARCHAR(20) | no |  |
| `enrolled_at` | DATETIME | no |  |
| `completed_at` | DATETIME | yes |  |
| `last_lesson_id` | VARCHAR(36) | yes | FK → `lessons.id` (SET NULL) |
| `last_activity_at` | DATETIME | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `uq_enrolment_user_course`: unique(user_id, course_id)

## `exercise_submissions`

| Column | Type | Null | Notes |
|---|---|---|---|
| `exercise_id` | VARCHAR(36) | no | FK → `exercises.id` (CASCADE) |
| `user_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE) |
| `attempt_no` | INTEGER | no |  |
| `payload` | JSON | no |  |
| `results` | JSON | no |  |
| `passed` | BOOLEAN | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `exercises`

| Column | Type | Null | Notes |
|---|---|---|---|
| `lesson_id` | VARCHAR(36) | no | FK → `lessons.id` (CASCADE), indexed |
| `title` | VARCHAR(160) | no |  |
| `kind` | VARCHAR(20) | no |  |
| `config` | JSON | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `ck_exercises_kind`: check kind in ('excel','sequence','checklist')

## `lesson_progress`

| Column | Type | Null | Notes |
|---|---|---|---|
| `user_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE) |
| `lesson_id` | VARCHAR(36) | no | FK → `lessons.id` (CASCADE) |
| `status` | VARCHAR(20) | no |  |
| `completed_at` | DATETIME | yes |  |
| `last_viewed_at` | DATETIME | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `uq_progress_user_lesson`: unique(user_id, lesson_id)

## `lesson_resources`

| Column | Type | Null | Notes |
|---|---|---|---|
| `lesson_id` | VARCHAR(36) | no | FK → `lessons.id` (CASCADE), indexed |
| `name` | VARCHAR(160) | no |  |
| `description` | VARCHAR(300) | no |  |
| `kind` | VARCHAR(10) | no |  |
| `url` | VARCHAR(500) | yes |  |
| `storage_name` | VARCHAR(100) | yes |  |
| `mime_type` | VARCHAR(100) | yes |  |
| `size_bytes` | INTEGER | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `lessons`

| Column | Type | Null | Notes |
|---|---|---|---|
| `module_id` | VARCHAR(36) | no | FK → `course_modules.id` (CASCADE), indexed |
| `title` | VARCHAR(160) | no |  |
| `summary` | VARCHAR(400) | no |  |
| `objectives` | JSON | no |  |
| `content` | JSON | no |  |
| `estimated_minutes` | INTEGER | no |  |
| `sort_order` | INTEGER | no |  |
| `required` | BOOLEAN | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `platform_settings`

| Column | Type | Null | Notes |
|---|---|---|---|
| `key` | VARCHAR(60) | no | PK |
| `value` | VARCHAR(300) | no |  |
| `updated_at` | DATETIME | no |  |

## `questions`

| Column | Type | Null | Notes |
|---|---|---|---|
| `quiz_id` | VARCHAR(36) | no | FK → `quizzes.id` (CASCADE), indexed |
| `text` | TEXT | no |  |
| `scenario` | TEXT | yes |  |
| `qtype` | VARCHAR(20) | no |  |
| `points` | INTEGER | no |  |
| `explanation` | TEXT | no |  |
| `sort_order` | INTEGER | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `ck_questions_type`: check qtype in ('single','multiple','truefalse','scenario')

## `quiz_attempts`

| Column | Type | Null | Notes |
|---|---|---|---|
| `quiz_id` | VARCHAR(36) | no | FK → `quizzes.id` (CASCADE) |
| `user_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE) |
| `attempt_no` | INTEGER | no |  |
| `score` | INTEGER | no |  |
| `max_score` | INTEGER | no |  |
| `percent` | FLOAT | no |  |
| `passed` | BOOLEAN | no |  |
| `quiz_version` | INTEGER | no |  |
| `submitted_at` | DATETIME | no |  |
| `id` | VARCHAR(36) | no | PK |

Constraints: `uq_attempt_no`: unique(quiz_id, user_id, attempt_no)

## `quiz_responses`

| Column | Type | Null | Notes |
|---|---|---|---|
| `attempt_id` | VARCHAR(36) | no | FK → `quiz_attempts.id` (CASCADE), indexed |
| `question_id` | VARCHAR(36) | no | FK → `questions.id` (CASCADE), indexed |
| `selected_option_ids` | JSON | no |  |
| `is_correct` | BOOLEAN | no |  |
| `awarded_points` | INTEGER | no |  |
| `id` | VARCHAR(36) | no | PK |

## `quizzes`

| Column | Type | Null | Notes |
|---|---|---|---|
| `course_id` | VARCHAR(36) | no | FK → `courses.id` (CASCADE), indexed |
| `lesson_id` | VARCHAR(36) | yes | FK → `lessons.id` (CASCADE), indexed |
| `title` | VARCHAR(160) | no |  |
| `description` | VARCHAR(400) | no |  |
| `pass_percent` | INTEGER | no |  |
| `is_final` | BOOLEAN | no |  |
| `allow_retries` | BOOLEAN | no |  |
| `max_attempts` | INTEGER | yes |  |
| `shuffle_questions` | BOOLEAN | no |  |
| `version` | INTEGER | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `ck_quizzes_pass`: check pass_percent between 1 and 100

## `training_assignments`

| Column | Type | Null | Notes |
|---|---|---|---|
| `course_id` | VARCHAR(36) | no | FK → `courses.id` (CASCADE), indexed |
| `assigned_to_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE), indexed |
| `assigned_by_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE) |
| `due_date` | DATE | yes |  |
| `note` | TEXT | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `uq_assignment_course_user`: unique(course_id, assigned_to_id)

## `user_profiles`

| Column | Type | Null | Notes |
|---|---|---|---|
| `user_id` | VARCHAR(36) | no | FK → `users.id` (CASCADE), unique |
| `full_name` | VARCHAR(120) | no |  |
| `job_title` | VARCHAR(120) | no |  |
| `department` | VARCHAR(120) | no |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

## `users`

| Column | Type | Null | Notes |
|---|---|---|---|
| `email` | VARCHAR(254) | no | unique, indexed |
| `password_hash` | VARCHAR(255) | no |  |
| `role` | VARCHAR(20) | no | indexed |
| `is_active` | BOOLEAN | no |  |
| `last_login_at` | DATETIME | yes |  |
| `id` | VARCHAR(36) | no | PK |
| `created_at` | DATETIME | no |  |
| `updated_at` | DATETIME | no |  |

Constraints: `ck_users_role`: check role in ('learner','trainer','admin')
