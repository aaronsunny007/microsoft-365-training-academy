# Completion report

Independent educational and portfolio project. Not affiliated with Microsoft. Certificates are platform completion records only. All data is fictional.

## 1. What was built

A full-stack training platform: React/TypeScript single-page app, FastAPI backend, SQLAlchemy models with an Alembic migration, four complete starter courses, a safe Excel formula engine and lab, server-side assessment grading, certificates, trainer course authoring and analytics, and admin management.

## 2. Features by module

| Module | Status |
|---|---|
| A Auth and roles | Done: sign-in, sign-out, session cookie, profile and password change, rate limiting, deactivation takes effect immediately |
| B Learner dashboard | Done: continue learning, stats, assignments, recent lessons and attempts, recommendations |
| C Catalogue | Done: search, filters, course detail, enrol |
| D Lesson player | Done: contents sidebar, 11 block types, resources, objectives, progress, previous and next |
| E Excel Learning Lab | Done: grid, formula bar, bold, chart, keyboard use, local autosave, server check |
| F, G, H Word, PowerPoint, Teams and OneDrive | Done as guided lessons with ordering and checklist exercises, not simulators |
| I Assessments | Done: 4 question types, retries, limits, review, versioning |
| J Certificates | Done: automatic, printable, reference number, disclaimer |
| K Trainer | Done: editor, quiz builder, publish rules, assignments, announcements, results, CSV |
| L Admin | Done: users, courses, categories, settings, audit log |

## 3. Architecture

See ARCHITECTURE.md.

## 4. Database

21 tables, see DATABASE_SCHEMA.md. SQLite in development.

## 5. Roles and demo accounts

Development only (`ENV=development`), password from `DEMO_PASSWORD` in `backend/.env`: `learner@academy.test`, `trainer@academy.test`, `admin@academy.test`, plus eight fictional learners with activity.

## 6. Installation

See INSTALLATION.md.

## 7. Launch commands

```powershell
# backend (from backend/, after setup)
.venv\Scripts\uvicorn app.main:app --port 8000
# frontend (from frontend/)
npm run dev
```

Then open http://localhost:5173. API docs: http://127.0.0.1:8000/api/docs.

## 8. Tests actually run

| Suite | Result |
|---|---|
| Backend pytest | 97 passed |
| Frontend Vitest | 50 passed (3 files) |
| Frontend type-check and production build | clean |
| Playwright end to end (Microsoft Edge) | 9 passed |
| Seed content validation | passed |
| External links in course content (7) | all returned HTTP 200 |

The 10 acceptance scenarios map to these: learner sign-in, enrol, lesson completion persisting, Excel exercise, quiz, certificate, trainer course creation and publish, trainer results, admin permissions and user management, responsive layout (no horizontal scroll at 375 px).

Bugs found by running the app, and fixed: sign-in succeeded on the server but the UI stayed on the login page (query cache cleared the observed session query); headings and links ignored Tailwind colour utilities (base styles were not in a layer); Excel grid columns collapsed; grid layouts overflowed on phones; hidden screen-reader text inside tables caused page-wide horizontal scroll; chart bars did not render during animation.

## 9. Known limitations

- No email-based password reset (admins reset passwords).
- Sign-in rate limiter is in memory and per process.
- Word, PowerPoint and Teams practice is not simulated.
- PostgreSQL untested; no container files.
- No automated accessibility audit; only Edge was used for browser tests.
- Deleting a quiz question also deletes its historical responses.
- No course duplication.
- The main JavaScript bundle is about 980 kB (289 kB gzipped); charts are not split out.
- The E2E run leaves test users and courses in the database.

## 10. Deployment

See INSTALLATION.md, "Deployment notes".

## 11. Future improvements

Email password reset and invitations, PostgreSQL CI run, axe accessibility checks, code-splitting charts, course duplication, richer Word and PowerPoint simulations, Docker packaging, and cohort-level reporting.
