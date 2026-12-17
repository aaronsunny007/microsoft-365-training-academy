import copy
import random
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Exercise, ExerciseSubmission, User
from app.schemas.course import ExerciseSubmitIn
from app.services.excel import Sheet, expand_range, parse_ref, ref_name, uses_function

HIDDEN_CHECK_KEYS = ("expected", "tolerance", "range", "function", "cell", "fn")


def learner_view(ex: Exercise) -> dict:
    """Exercise config safe to send to a learner: expected answers are removed from checks."""
    cfg = copy.deepcopy(ex.config)
    if ex.kind == "excel":
        cfg["checks"] = [{"id": c.get("id"), "description": c.get("description", "")} for c in cfg.get("checks", [])]
    elif ex.kind == "sequence":
        items = cfg.get("items", [])
        shuffled = items[:]
        random.Random(ex.id).shuffle(shuffled)
        if shuffled == items and len(items) > 1:
            shuffled.reverse()
        cfg["items"] = shuffled
    return {"id": ex.id, "title": ex.title, "kind": ex.kind, "config": cfg}


def _close(a: Any, b: Any, tol: float) -> bool:
    if isinstance(b, (int, float)) and not isinstance(b, bool):
        return isinstance(a, (int, float)) and not isinstance(a, bool) and abs(a - b) <= tol
    return isinstance(a, str) and a.strip().lower() == str(b).strip().lower()


def _cells_of(spec: str) -> list[str]:
    return expand_range(spec) if ":" in spec else [ref_name(*(parse_ref(spec) or (1, 1)))]


def validate_excel(cfg: dict, sub: ExerciseSubmitIn) -> list[dict]:
    sheet = Sheet(sub.cells or {})
    bold = {ref_name(*p) for r in (sub.bold or []) if (p := parse_ref(r))}
    out = []
    for i, c in enumerate(cfg.get("checks", [])):
        t, spec = c["type"], c.get("cell", c.get("range", "A1"))
        cells, ok = _cells_of(spec), False
        if t == "value":
            ok = _close(sheet.value(cells[0]), c.get("expected"), float(c.get("tolerance", 0.005)))
        elif t == "formula":
            ok = all(isinstance(sheet.raw.get(x), str) and sheet.raw[x].startswith("=") for x in cells)
        elif t == "function":
            ok = all(uses_function(sheet.raw.get(x), c.get("function", "SUM")) for x in cells)
        elif t == "filled":
            ok = all(sheet.raw.get(x) not in (None, "") for x in cells)
        elif t == "bold":
            ok = all(x in bold for x in cells)
        elif t == "chart":
            ch = sub.chart or {}
            ok = str(ch.get("range", "")).replace("$", "").upper() == str(c.get("range", "")).upper() and ch.get("type") in c.get("types", ["bar", "column", "line"])
        out.append({"id": c.get("id", f"c{i}"), "description": c.get("description", ""), "passed": bool(ok),
                    "feedback": c.get("pass_feedback", "Correct.") if ok else c.get("fail_feedback", "Not quite yet. Re-read the instruction and check your cell.")})
    return out


def validate(ex: Exercise, sub: ExerciseSubmitIn) -> list[dict]:
    cfg = ex.config
    if ex.kind == "excel":
        return validate_excel(cfg, sub)
    if ex.kind == "sequence":
        correct = [i["id"] for i in cfg["items"]]
        order = sub.order or []
        if sorted(order) != sorted(correct):
            raise HTTPException(422, "Submit every step exactly once.")
        return [
            {"id": cid, "description": next(i["text"] for i in cfg["items"] if i["id"] == cid), "passed": order[idx] == cid,
             "feedback": "In the right place." if order[idx] == cid else "This step belongs elsewhere in the sequence."}
            for idx, cid in enumerate(correct)
        ]
    checked = set(sub.checked or [])
    valid = {i["id"] for i in cfg["items"]}
    if not checked <= valid:
        raise HTTPException(422, "Unknown checklist item.")
    return [{"id": i["id"], "description": i["text"], "passed": i["id"] in checked,
             "feedback": "Checked." if i["id"] in checked else "Not yet checked."} for i in cfg["items"]]


def submit(db: Session, user: User, ex: Exercise, sub: ExerciseSubmitIn) -> ExerciseSubmission:
    results = validate(ex, sub)
    n = db.scalar(select(func.count()).select_from(ExerciseSubmission).where(ExerciseSubmission.exercise_id == ex.id, ExerciseSubmission.user_id == user.id)) or 0
    payload = sub.model_dump(exclude_none=True)
    row = ExerciseSubmission(exercise_id=ex.id, user_id=user.id, attempt_no=n + 1, payload=payload, results=results, passed=all(r["passed"] for r in results))
    db.add(row)
    db.commit()
    return row


def has_passed(db: Session, user_id: str, exercise_id: str) -> bool:
    return bool(db.scalar(select(func.count()).select_from(ExerciseSubmission).where(
        ExerciseSubmission.exercise_id == exercise_id, ExerciseSubmission.user_id == user_id, ExerciseSubmission.passed.is_(True))))
