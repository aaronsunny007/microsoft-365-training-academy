# Installation

## Requirements

- Python 3.12 (3.11 should work)
- Node.js 20 or newer with npm
- Windows, macOS or Linux. The commands below are PowerShell; on macOS or Linux use `source .venv/bin/activate` and `cp`.
- For the end-to-end tests: Microsoft Edge (already on Windows), or `npx playwright install chromium` and `E2E_CHANNEL=chromium`.

PostgreSQL is optional. Development uses SQLite, which needs nothing installed.

## 1. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env          # then edit .env (see "Configuration")
.venv\Scripts\alembic upgrade head      # creates the 21 tables
.venv\Scripts\python -m scripts.seed    # starter courses; demo users only if ENV=development
.venv\Scripts\uvicorn app.main:app --port 8000
```

Check it: <http://127.0.0.1:8000/api/health> returns `{"status":"ok"}`. Interactive API docs: <http://127.0.0.1:8000/api/docs>.

The seed is idempotent: running it again does not duplicate courses.

## 2. Frontend

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Vite proxies `/api` to `http://127.0.0.1:8000`, so the browser sees one origin and the cookie works without CORS. To point at another backend, set `VITE_API_URL` at build time.

Production build: `npm run build` writes static files to `frontend/dist`.

## Configuration (`backend/.env`)

| Variable | Default | Meaning |
|---|---|---|
| `ENV` | `development` | `development`, `production` or `test`. Demo accounts are only seeded in `development`. |
| `DATABASE_URL` | `sqlite:///./academy.db` | SQLAlchemy URL. |
| `SECRET_KEY` | none | Signs session tokens. **Required in production** (the app refuses to start without it). Generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. |
| `COOKIE_SECURE` | `false` | Set `true` behind HTTPS. |
| `CORS_ORIGINS` | localhost:5173 | Comma-separated allowed origins. Not needed when the frontend and API share an origin. |
| `DEMO_PASSWORD` | none | Password for seeded demo accounts. Required to seed them. |
| `DEMO_*_EMAIL` | `*@academy.test` | Demo account emails. |
| `MAX_UPLOAD_BYTES` | 5 MB | Resource upload limit. |

`.env` is git-ignored. Do not commit it.

## Resetting the development database

```powershell
cd backend
Remove-Item academy.db
.venv\Scripts\alembic upgrade head
.venv\Scripts\python -m scripts.seed
```

The end-to-end tests create their own users and courses in whatever database the backend is using, so reset after running them if you want a tidy demo.

## PostgreSQL (not exercised in this build)

PostgreSQL was not available where this was built, so this path is **untested**. The models use portable SQLAlchemy types and the migration is generic, so it is expected to work:

```powershell
cd backend
.venv\Scripts\pip install -r requirements-postgres.txt
# in .env:  DATABASE_URL=postgresql+psycopg://academy:CHANGE_ME@localhost:5432/academy
.venv\Scripts\alembic upgrade head
```

Run the backend test suite against it before relying on it.

## Deployment notes

This is a standard two-part deployment.

1. **API:** run `uvicorn app.main:app --host 127.0.0.1 --port 8000` (add `--workers 2` or use gunicorn with uvicorn workers) behind a reverse proxy, with `ENV=production`, a real `SECRET_KEY`, `COOKIE_SECURE=true` and a PostgreSQL `DATABASE_URL`. Run `alembic upgrade head` on every release. Do **not** run the demo seed in production; `python -m scripts.seed` only adds the four starter courses there, and that part is safe.
2. **Frontend:** serve `frontend/dist` as static files from the same host and route `/api/` to the API, so cookies stay same-origin. Make unknown paths fall back to `index.html` (single-page app).
3. **Files:** uploaded resources live in `backend/storage/resources`. Put that on persistent storage and back it up with the database.
4. **Backups:** back up the database and the storage folder together.
5. **Before real users:** create the first administrator with `python -m scripts.create_admin you@example.org "Your Name"` (run from `backend/`; the password is prompted for, or read from `ADMIN_PASSWORD`), because demo accounts are not created in production. Add HTTPS, rate limiting at the proxy (the built-in sign-in limiter is per process and in memory), and email-based password reset if you need self-service recovery (not included).

No container files are provided and none were tested.
