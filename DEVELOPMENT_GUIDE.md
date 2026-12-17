# Development guide

## Layout

```
backend/
  app/{api,core,database,models,schemas,services}/
  alembic/versions/         migrations (0001 creates everything)
  scripts/seed.py           starter curriculum + dev-only demo data
  scripts/content/          course content as Python (dsl.py helpers; excel, word, powerpoint, teams)
  scripts/create_admin.py   first admin for production
  tests/                    pytest
frontend/
  src/{pages,features,components,layouts,hooks,lib}/
  src/pages/{trainer,admin}/
  e2e/                      Playwright
docs/API.md
```

## Everyday commands

| Task | Command |
|---|---|
| Backend with reload | `cd backend; .venv\Scripts\uvicorn app.main:app --reload --port 8000` |
| Frontend | `cd frontend; npm run dev` |
| Backend tests | `cd backend; .venv\Scripts\python -m pytest -q tests` |
| Frontend unit tests | `cd frontend; npm test` |
| Type-check and build | `cd frontend; npm run build` |
| End-to-end tests | `cd frontend; npm run e2e` (both servers running) |

## Adding or changing course content

Edit the files in `backend/scripts/content/`. `scripts/seed.py` validates every block, exercise and quiz against the same Pydantic schemas the API uses (`validate_content()`), so bad content fails before it reaches the database. The seed is idempotent and skips courses that already exist, so for edits to an existing database use the trainer UI, or reset the dev database (INSTALLATION.md).

## Adding a lesson block type

1. Add the type and its required fields in `app/schemas/course.py` (`BlockType`, the `need` map).
2. Add it to `Block` in `frontend/src/lib/types.ts`.
3. Render it in `frontend/src/features/lesson/BlockRenderer.tsx` as React text (never `dangerouslySetInnerHTML`).
4. Add editor fields in `frontend/src/pages/trainer/LessonEditor.tsx` (`BLOCK_LABELS`, `fresh`, `BlockFields`).

## Adding an Excel check type

Implement it in `validate_excel` (`app/services/exercises.py`), add the name to the allow-list in `ExerciseIn` (`app/schemas/course.py`), and add a test in `tests/test_excel.py`. Mirror any new function in `frontend/src/lib/formula.ts` and `formula.test.ts`, and in `app/services/excel.py`.

## Database changes

```powershell
cd backend
# edit models in app/models/
.venv\Scripts\alembic revision --autogenerate -m "describe the change"
# read the generated file in alembic/versions/ before applying
.venv\Scripts\alembic upgrade head
```

SQLite migrations use batch mode (`render_as_batch` in `alembic/env.py`).

## Conventions

- Authorise in the route with the role dependency, and check ownership with `assert_manage` for trainer data.
- Raise `HTTPException` with a plain-language message; the handler wraps it in the standard error body.
- Shortcuts with a known limit are marked in code with a `shortcut:` comment.
- Frontend forms use React Hook Form with a Zod schema, show field errors under the field and server errors in an alert or toast.
- All API calls go through `src/lib/api.ts`, which adds the CSRF header and turns failures into `ApiError`.
