# Microsoft 365 Interactive Training Academy

A web-based learning platform for practising everyday Microsoft 365 skills: Excel, Word, PowerPoint, and Teams with OneDrive. Learners follow structured lessons, practise in an interactive **Excel Learning Lab**, take server-graded assessments and earn a completion certificate. Trainers build and publish courses and see learner results. Administrators manage people, categories and settings.

> **Independent educational and portfolio project.** It is not affiliated with, endorsed by, or sponsored by Microsoft. Microsoft, Excel, Word, PowerPoint, Teams and OneDrive are trademarks of Microsoft Corporation, used here only to name the topics being taught. The Excel Learning Lab is a simplified practice sheet, not Microsoft Excel. Certificates are **platform completion records only**, never Microsoft certification or accreditation. All people, organisations and data in the demo are fictional.

## What is in it

| Area | What you get |
|---|---|
| Accounts | Sign in with email and password. Three roles: learner, trainer, admin. Passwords are Argon2-hashed; the session is an HttpOnly cookie. |
| Learning | Dashboard, course catalogue with search and filters, course pages, a three-column lesson player (contents, lesson, objectives and resources), progress that is saved on the server. |
| Excel Learning Lab | A spreadsheet grid with a formula bar, bold, a simple chart, keyboard navigation and reset. Formulas run in a **safe parser (no `eval`)**: `SUM AVERAGE MIN MAX COUNT COUNTA COUNTBLANK COUNTIF IF ROUND`. The server re-checks the learner's work against hidden expected answers. |
| Word, PowerPoint, Teams and OneDrive | Guided lessons with steps, callouts, worked examples, downloadable resources, ordering exercises and self-check task lists. |
| Assessments | Single, multiple, true/false and scenario questions. Marked on the server only; answers are never sent to the browser before marking. Retries, attempt limits, review with explanations. |
| Certificates | Issued automatically when every required lesson is complete and the final assessment is passed. Printable, with a reference number. |
| Trainer | Course, module, lesson and block editor, resources (file or link), exercises, quiz builder, publish and unpublish, assignments, announcements, results with filters, question difficulty and CSV export. |
| Admin | Users (create, edit, deactivate, reset password), course status, categories, platform settings, audit log. |
| Starter content | Four complete courses (Excel 8 lessons, Word 6, PowerPoint 5, Teams and OneDrive 6), each with knowledge checks and a final assessment. |

## Quick start (Windows, two terminals)

Prerequisites: Python 3.12, Node.js 20 or newer. Full detail is in [INSTALLATION.md](INSTALLATION.md).

```powershell
# Terminal 1: backend (http://127.0.0.1:8000)
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
.venv\Scripts\alembic upgrade head
.venv\Scripts\python -m scripts.seed
.venv\Scripts\uvicorn app.main:app --port 8000
```

```powershell
# Terminal 2: frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. In development the sign-in page has buttons that fill in the demo emails; the shared demo password is `DEMO_PASSWORD` in `backend/.env`.

| Role | Email | Lands on |
|---|---|---|
| Learner | `learner@academy.test` | Dashboard |
| Trainer | `trainer@academy.test` | Training dashboard |
| Admin | `admin@academy.test` | Administration |

Demo accounts and fictional learner activity are created **only when `ENV=development`**. Nothing is hard-coded: the password comes from the environment.

## Documentation

- [INSTALLATION.md](INSTALLATION.md): set-up, configuration, PostgreSQL, production notes
- [ARCHITECTURE.md](ARCHITECTURE.md): how the pieces fit, security model, key decisions
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md): all 21 tables (generated from the models)
- [docs/API.md](docs/API.md): conventions and route index; live reference at `/api/docs`
- [DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md): project layout, how to add content, an exercise type, a migration
- [TESTING.md](TESTING.md): the three test suites and how to run them
- [COMPLETION_REPORT.md](COMPLETION_REPORT.md): what was built, test results, limitations, next steps
