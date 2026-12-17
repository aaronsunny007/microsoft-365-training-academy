"""Tiny helpers for writing course content compactly. Everything here produces plain dicts."""


def H(text, level=2): return {"type": "heading", "text": text, "level": level}
def P(text): return {"type": "text", "text": text}
def STEPS(title, *items): return {"type": "steps", "title": title, "items": list(items)}
def CALL(variant, text, title=None): return {"type": "callout", "variant": variant, "text": text, **({"title": title} if title else {})}
def TASK(title, *items): return {"type": "task", "title": title, "items": list(items)}
def DIAGRAM(title, *items): return {"type": "diagram", "title": title, "items": list(items)}
def TABLE(headers, *rows): return {"type": "table", "headers": headers, "rows": [list(r) for r in rows]}
def EXAMPLE(text, title=None): return {"type": "example", "text": text, **({"title": title} if title else {})}
def LINK(label, url): return {"type": "link", "label": label, "url": url}


def Q(text, options, explanation, scenario=None):
    """options: list of strings; a trailing '*' marks a correct option. One star = single choice, 2+ = multiple."""
    opts = [{"text": o.rstrip("*"), "is_correct": o.endswith("*")} for o in options]
    correct = sum(o["is_correct"] for o in opts)
    qtype = "scenario" if scenario else ("multiple" if correct > 1 else "single")
    return {"text": text, "scenario": scenario, "qtype": qtype, "points": 1, "explanation": explanation, "options": opts}


def TF(statement, answer, explanation):
    return {"text": statement, "scenario": None, "qtype": "truefalse", "points": 1, "explanation": explanation,
            "options": [{"text": "True", "is_correct": answer}, {"text": "False", "is_correct": not answer}]}


def QUIZ(title, *questions, pass_percent=70, final=False, description="", shuffle=False, retries=True):
    return {"title": title, "description": description, "pass_percent": pass_percent, "is_final": final, "allow_retries": retries,
            "shuffle_questions": shuffle, "questions": list(questions)}


def RES(name, description, filename, text): return {"name": name, "description": description, "filename": filename, "text": text}


def SEQ(title, prompt, *steps):
    """Steps are given in the correct order."""
    return {"title": title, "kind": "sequence", "config": {"prompt": prompt, "items": [{"id": f"s{i}", "text": s} for i, s in enumerate(steps, 1)]}}


def CHECKLIST(title, intro, *items):
    return {"title": title, "kind": "checklist", "config": {"intro": intro, "items": [{"id": f"i{i}", "text": s} for i, s in enumerate(items, 1)]}}


def XL(title, objective, scenario, instructions, dataset, checks, rows=12, cols=7, chart=False, widths=None):
    return {"title": title, "kind": "excel", "config": {
        "objective": objective, "scenario": scenario, "instructions": instructions, "dataset": dataset, "checks": checks,
        "rows": rows, "cols": cols, "chart": chart, "widths": widths or {}}}


def chk(id, description, type, cell, **kw): return {"id": id, "description": description, "type": type, "cell": cell, **kw}
