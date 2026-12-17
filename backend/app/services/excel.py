"""Safe spreadsheet formula engine for the Excel learning lab (no eval, no code execution).

Supports numbers, text, cell refs, ranges, + - * / ^ & % comparisons and the functions in FUNCS.
The browser has a matching TypeScript engine (frontend/src/lib/formula.ts) for live feedback;
this one is authoritative for exercise validation.
"""
from __future__ import annotations

import math
import re
from typing import Any

MAX_FORMULA_LEN = 500
MAX_DEPTH = 40
COL_MAX = 26
ROW_MAX = 60


class XlError(str):
    """Spreadsheet error value such as #DIV/0!."""


DIV0, VALUE, NAME, REF, CIRC, NA = (XlError(x) for x in ("#DIV/0!", "#VALUE!", "#NAME?", "#REF!", "#CIRC!", "#N/A"))

_TOKEN = re.compile(
    r"""\s*(?:
    (?P<num>\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|
    (?P<str>"(?:[^"]|"")*")|
    (?P<range>\$?[A-Za-z]{1,2}\$?\d{1,3}:\$?[A-Za-z]{1,2}\$?\d{1,3})|
    (?P<func>[A-Za-z][A-Za-z0-9.]*)(?=\()|
    (?P<ref>\$?[A-Za-z]{1,2}\$?\d{1,3})|
    (?P<op><=|>=|<>|[-+*/^&=<>%(),])
    )""",
    re.X,
)


def parse_ref(ref: str) -> tuple[int, int] | None:
    m = re.fullmatch(r"\$?([A-Za-z]{1,2})\$?(\d{1,3})", ref.strip())
    if not m:
        return None
    col = 0
    for ch in m.group(1).upper():
        col = col * 26 + ord(ch) - 64
    return col, int(m.group(2))


def ref_name(col: int, row: int) -> str:
    s = ""
    while col:
        col, r = divmod(col - 1, 26)
        s = chr(65 + r) + s
    return f"{s}{row}"


def expand_range(rng: str) -> list[str]:
    a, b = rng.split(":")
    (c1, r1), (c2, r2) = parse_ref(a) or (0, 0), parse_ref(b) or (0, 0)
    if not (c1 and c2):
        return []
    c1, c2, r1, r2 = min(c1, c2), max(c1, c2), min(r1, r2), max(r1, r2)
    return [ref_name(c, r) for r in range(r1, r2 + 1) for c in range(c1, c2 + 1)]


class FormulaError(Exception):
    def __init__(self, err: XlError):
        self.err = err


class _Parser:
    def __init__(self, text: str, sheet: "Sheet", stack: tuple[str, ...]):
        self.sheet, self.stack = sheet, stack
        self.toks: list[tuple[str, str]] = []
        pos = 0
        while pos < len(text):
            m = _TOKEN.match(text, pos)
            if not m or m.end() == pos:
                if text[pos:].strip() == "":
                    break
                raise FormulaError(NAME)
            kind = m.lastgroup or ""
            self.toks.append((kind, m.group(kind)))
            pos = m.end()
        self.i = 0

    def peek(self) -> tuple[str, str]:
        return self.toks[self.i] if self.i < len(self.toks) else ("end", "")

    def take(self) -> tuple[str, str]:
        t = self.peek()
        self.i += 1
        return t

    def expect(self, op: str) -> None:
        if self.take() != ("op", op):
            raise FormulaError(VALUE)

    def parse(self) -> Any:
        v = self.comparison()
        if self.peek()[0] != "end":
            raise FormulaError(VALUE)
        return v

    def comparison(self) -> Any:
        left = self.concat()
        while self.peek()[0] == "op" and self.peek()[1] in ("=", "<>", "<", ">", "<=", ">="):
            op = self.take()[1]
            right = self.concat()
            left = _compare(left, op, right)
        return left

    def concat(self) -> Any:
        left = self.additive()
        while self.peek() == ("op", "&"):
            self.take()
            left = _text(left) + _text(self.additive())
        return left

    def additive(self) -> Any:
        left = self.term()
        while self.peek() in (("op", "+"), ("op", "-")):
            op = self.take()[1]
            r = _num(self.term())
            left = _num(left) + r if op == "+" else _num(left) - r
        return left

    def term(self) -> Any:
        left = self.power()
        while self.peek()[0] == "op" and self.peek()[1] in ("*", "/"):
            op = self.take()[1]
            r = _num(self.power())
            if op == "/":
                if r == 0:
                    raise FormulaError(DIV0)
                left = _num(left) / r
            else:
                left = _num(left) * r
        return left

    def power(self) -> Any:
        base = self.unary()
        while self.peek() == ("op", "^"):
            self.take()
            try:
                base = _num(base) ** _num(self.unary())
            except (OverflowError, ZeroDivisionError):
                raise FormulaError(VALUE)
            if isinstance(base, complex):
                raise FormulaError(VALUE)
        return base

    def unary(self) -> Any:
        if self.peek() in (("op", "-"), ("op", "+")):
            op = self.take()[1]
            v = _num(self.unary())
            return -v if op == "-" else v
        return self.postfix()

    def postfix(self) -> Any:
        v = self.primary()
        while self.peek() == ("op", "%"):
            self.take()
            v = _num(v) / 100
        return v

    def primary(self) -> Any:
        kind, val = self.take()
        if kind == "num":
            return float(val)
        if kind == "str":
            return val[1:-1].replace('""', '"')
        if kind == "ref":
            return self.sheet.cell_value(val, self.stack)
        if kind == "range":
            return [self.sheet.cell_value(r, self.stack) for r in expand_range(val)]
        if kind == "func":
            return self.call(val.upper())
        if (kind, val) == ("op", "("):
            v = self.comparison()
            self.expect(")")
            return v
        raise FormulaError(VALUE)

    def call(self, name: str) -> Any:
        if name not in FUNCS:
            raise FormulaError(NAME)
        self.expect("(")
        if name == "IF":
            return self.call_if()
        args: list[Any] = []
        if self.peek() != ("op", ")"):
            args.append(self.comparison())
            while self.peek() == ("op", ","):
                self.take()
                args.append(self.comparison())
        self.expect(")")
        return FUNCS[name](args)

    def call_if(self) -> Any:
        # evaluate lazily so the unused branch cannot raise an error
        cond = self.comparison()
        branches: list[tuple[int, int]] = []
        for _ in range(2):
            if self.peek() != ("op", ","):
                break
            self.take()
            branches.append((self.i, self.skip_arg()))
        self.expect(")")
        truthy = bool(_num(cond)) if not isinstance(cond, bool) else cond
        idx = 0 if truthy else 1
        if idx >= len(branches):
            return truthy
        start, _ = branches[idx]
        saved = self.i
        self.i = start
        v = self.comparison()
        self.i = saved
        return v

    def skip_arg(self) -> int:
        depth = 0
        while True:
            kind, val = self.peek()
            if kind == "end":
                raise FormulaError(VALUE)
            if kind == "op" and val == "(":
                depth += 1
            elif kind == "op" and val == ")":
                if depth == 0:
                    return self.i
                depth -= 1
            elif kind == "op" and val == "," and depth == 0:
                return self.i
            self.i += 1


def _num(v: Any) -> float:
    if isinstance(v, XlError):
        raise FormulaError(v)
    if isinstance(v, list):
        raise FormulaError(VALUE)
    if v is None or v == "":
        return 0.0
    if isinstance(v, bool):
        return 1.0 if v else 0.0
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(v)
    except (TypeError, ValueError):
        raise FormulaError(VALUE)


def _text(v: Any) -> str:
    if isinstance(v, XlError):
        raise FormulaError(v)
    if v is None:
        return ""
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    if isinstance(v, float) and v == int(v) and abs(v) < 1e15:
        return str(int(v))
    return str(v)


def _compare(a: Any, op: str, b: Any) -> bool:
    for x in (a, b):
        if isinstance(x, XlError):
            raise FormulaError(x)
    if a is None:
        a = "" if isinstance(b, str) else 0.0
    if b is None:
        b = "" if isinstance(a, str) else 0.0
    a, b = (float(a) if isinstance(a, bool) else a), (float(b) if isinstance(b, bool) else b)
    if isinstance(a, str) and isinstance(b, str):
        a, b = a.lower(), b.lower()
    elif isinstance(a, str) != isinstance(b, str):  # text sorts after numbers, as in Excel
        a, b = (1, 0) if isinstance(a, str) else (0, 1)
    return {"=": a == b, "<>": a != b, "<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b}[op]


def _flat(args: list[Any]) -> tuple[list[Any], list[Any]]:
    """Return (range values, direct values)."""
    rng, direct = [], []
    for a in args:
        (rng if isinstance(a, list) else direct).append(a)
    flat = [x for r in rng for x in r]
    for x in flat + direct:
        if isinstance(x, XlError):
            raise FormulaError(x)
    return flat, direct


def _numbers(args: list[Any]) -> list[float]:
    flat, direct = _flat(args)
    out = [float(x) for x in flat if isinstance(x, (int, float)) and not isinstance(x, bool)]
    out += [_num(x) for x in direct]
    return out


def _sum(a): return sum(_numbers(a))
def _avg(a):
    n = _numbers(a)
    if not n:
        raise FormulaError(DIV0)
    return sum(n) / len(n)
def _min(a): n = _numbers(a); return min(n) if n else 0.0
def _max(a): n = _numbers(a); return max(n) if n else 0.0
def _count(a):
    flat, direct = _flat(a)
    return float(len([x for x in flat if isinstance(x, (int, float)) and not isinstance(x, bool)]) + len(direct))
def _counta(a):
    flat, direct = _flat(a)
    return float(len([x for x in flat if x not in (None, "")]) + len(direct))
def _countblank(a):
    flat, _ = _flat(a)
    return float(len([x for x in flat if x in (None, "")]))
def _round(a):
    if len(a) != 2:
        raise FormulaError(VALUE)
    n, d = _num(a[0]), int(_num(a[1]))
    f = 10 ** d
    return math.floor(abs(n) * f + 0.5) / f * (1 if n >= 0 else -1)  # Excel rounds half away from zero
def _countif(a):
    if len(a) != 2 or not isinstance(a[0], list):
        raise FormulaError(VALUE)
    crit = a[1]
    op, target = "=", crit
    if isinstance(crit, str):
        m = re.fullmatch(r"(<=|>=|<>|<|>|=)?(.*)", crit)
        op, target = (m.group(1) or "="), m.group(2)  # type: ignore[union-attr]
        try:
            target = float(target)
        except ValueError:
            pass
    n = 0
    for x in a[0]:
        if x is None or isinstance(x, XlError):
            continue
        if isinstance(target, float) != (isinstance(x, (int, float)) and not isinstance(x, bool)):
            if op == "<>":
                n += 1
            continue
        if _compare(x, op, target):
            n += 1
    return float(n)


FUNCS = {
    "SUM": _sum, "AVERAGE": _avg, "MIN": _min, "MAX": _max, "COUNT": _count, "COUNTA": _counta,
    "COUNTBLANK": _countblank, "ROUND": _round, "COUNTIF": _countif, "IF": None,
}


def parse_input(raw: Any) -> Any:
    """Turn what a learner typed into a stored cell value: None, float or str (formulas stay as text)."""
    if raw is None:
        return None
    if isinstance(raw, (int, float)) and not isinstance(raw, bool):
        return float(raw)
    s = str(raw)
    if s.strip() == "":
        return None
    if s.startswith("="):
        return s
    try:
        return float(s.replace(",", ""))
    except ValueError:
        return s


class Sheet:
    def __init__(self, cells: dict[str, Any]):
        self.raw: dict[str, Any] = {}
        for k, v in cells.items():
            pos = parse_ref(k)
            if pos and pos[0] <= COL_MAX and pos[1] <= ROW_MAX:
                self.raw[ref_name(*pos)] = parse_input(v)
        self._cache: dict[str, Any] = {}

    def cell_value(self, ref: str, stack: tuple[str, ...] = ()) -> Any:
        pos = parse_ref(ref)
        if not pos or pos[0] > COL_MAX or pos[1] > ROW_MAX:
            raise FormulaError(REF)
        key = ref_name(*pos)
        if key in stack:
            raise FormulaError(CIRC)
        if len(stack) > MAX_DEPTH:
            raise FormulaError(REF)
        if key in self._cache:
            return self._cache[key]
        raw = self.raw.get(key)
        if isinstance(raw, str) and raw.startswith("="):
            try:
                if len(raw) > MAX_FORMULA_LEN:
                    raise FormulaError(VALUE)
                val = _Parser(raw[1:], self, stack + (key,)).parse()
                if isinstance(val, list):
                    val = VALUE
            except FormulaError as e:
                val = e.err
            except RecursionError:
                val = VALUE
        else:
            val = raw
        if isinstance(val, XlError) and stack:
            raise FormulaError(val)  # propagate errors into dependants
        self._cache[key] = val
        return val

    def value(self, ref: str) -> Any:
        try:
            return self.cell_value(ref)
        except FormulaError as e:
            return e.err


def uses_function(raw: Any, fn: str) -> bool:
    return isinstance(raw, str) and raw.startswith("=") and re.search(rf"\b{re.escape(fn.upper())}\s*\(", raw.upper()) is not None


def evaluate_formula(formula: str, cells: dict[str, Any] | None = None) -> Any:
    """Convenience for tests: evaluate '=SUM(A1:A3)' against a dict of cells."""
    sheet = Sheet(cells or {})
    sheet.raw["Z60"] = formula
    return sheet.value("Z60")
