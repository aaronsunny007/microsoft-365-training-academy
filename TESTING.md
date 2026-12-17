# Testing

Three suites. Counts below are from the last full run; see COMPLETION_REPORT.md for the run record.

## 1. Backend (pytest)

```powershell
cd backend
.venv\Scripts\python -m pytest -q tests
```

Uses a temporary SQLite database per run and fast fixtures; takes about 1.5 minutes because Argon2 hashing is deliberately slow. Covers: sign-in, wrong password, rate limiting, deactivated users; role permissions for every router (learner, trainer, other trainer, admin); enrolment, lesson completion rules, progress percentages, certificates; quiz grading for all question types, retries, attempt limits and no answer leakage; the formula engine (functions, errors, circular references, injection attempts); trainer overview, report, attempts list, CSV safety, publish validation; uploads; admin user, category and settings management and the audit log.

## 2. Frontend unit and component tests (Vitest)

```powershell
cd frontend
npm test
```

Covers the TypeScript formula engine (mirrors the Python tests), formatting helpers, form schemas (sign-in, profile, password change), the progress bar, pagination, and the Excel lab component (typing a formula, error display, what is sent on submit, saving and reset).

## 3. End-to-end (Playwright)

Needs both servers running (INSTALLATION.md) and a seeded development database. It drives the installed Microsoft Edge, so no browser download is needed.

```powershell
cd frontend
npm run e2e
```

To use Chromium instead: `npx playwright install chromium`, then `$env:E2E_CHANNEL="chromium"; npm run e2e`.

The tests run in order and share one fresh learner and one fresh course made during the run (created through the admin API and the trainer UI), so they do not depend on seeded progress. Scenarios:

1. Wrong password is rejected, then a learner signs in; a learner is kept out of trainer pages.
2. Learner enrols in Excel Fundamentals, completes a lesson, completes the Excel lab exercise with real formulas, and progress persists after reload.
3. Wrong exercise work gets feedback, and the server refuses lesson completion until the exercise passes.
4. Trainer creates a course, sees publish blocked with a clear reason, fills in details, adds a module, lesson, block and final assessment, and publishes.
5. Learner enrols in that course, completes the lesson, fails then passes the final assessment (server-graded), and sees the certificate.
6. Trainer opens results: learner row, attempts (failed and passed), CSV download.
7. A trainer is refused admin pages and the admin API (403).
8. Admin creates a user in the UI; once deactivated, their open session stops working and sign-in is refused.
9. No horizontal scrolling at 375 px on learner and trainer pages; the mobile menu opens.

The run leaves test users and courses in the database. Reset the development database afterwards if you want a clean demo (INSTALLATION.md).

## What is not covered

- No automated accessibility audit (axe) and no screen-reader testing. Semantics, labels, focus styles, skip link and reduced-motion support are built in and were checked by eye only.
- No load or performance testing.
- No PostgreSQL run.
- Only Edge (Chromium) was used for browser tests; Firefox and Safari are untested.
