/**
 * Safe spreadsheet formula engine for the Excel learning lab. It parses formulas itself and never uses eval or Function.
 * The backend has an equivalent engine (backend/app/services/excel.py) which is authoritative when work is checked.
 */
export class XlError { constructor(public code: string) {} toString() { return this.code; } }
export const E = { DIV0: new XlError("#DIV/0!"), VALUE: new XlError("#VALUE!"), NAME: new XlError("#NAME?"), REF: new XlError("#REF!"), CIRC: new XlError("#CIRC!") };
export type Value = number | string | boolean | null | XlError;

export const COL_MAX = 26;
export const ROW_MAX = 60;
const MAX_LEN = 500;

const TOKEN = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|("(?:[^"]|"")*")|(\$?[A-Za-z]{1,2}\$?\d{1,3}:\$?[A-Za-z]{1,2}\$?\d{1,3})|([A-Za-z][A-Za-z0-9.]*)(?=\()|(\$?[A-Za-z]{1,2}\$?\d{1,3})|(<=|>=|<>|[-+*/^&=<>%(),]))/y;
type Tok = { k: "num" | "str" | "range" | "func" | "ref" | "op" | "end"; v: string };
class Fail extends Error { constructor(public err: XlError) { super(err.code); } }

export function parseRef(ref: string): [number, number] | null {
  const m = /^\$?([A-Za-z]{1,2})\$?(\d{1,3})$/.exec(ref.trim());
  if (!m) return null;
  let col = 0;
  for (const ch of m[1].toUpperCase()) col = col * 26 + ch.charCodeAt(0) - 64;
  return [col, Number(m[2])];
}
export function refName(col: number, row: number): string {
  let s = "";
  while (col > 0) { const r = (col - 1) % 26; s = String.fromCharCode(65 + r) + s; col = Math.floor((col - 1) / 26); }
  return `${s}${row}`;
}
export function expandRange(rng: string): string[] {
  const [a, b] = rng.split(":");
  const p = parseRef(a), q = parseRef(b);
  if (!p || !q) return [];
  const out: string[] = [];
  for (let r = Math.min(p[1], q[1]); r <= Math.max(p[1], q[1]); r++) for (let c = Math.min(p[0], q[0]); c <= Math.max(p[0], q[0]); c++) out.push(refName(c, r));
  return out;
}

/** Convert what someone typed into a stored value: null, number, or text (formulas stay as text starting with "="). */
export function parseInput(raw: string | number | null | undefined): string | number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return raw;
  if (raw.trim() === "") return null;
  if (raw.startsWith("=")) return raw;
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) && /^[-+]?[\d,]*\.?\d+(e[-+]?\d+)?$/i.test(raw.trim()) ? n : raw;
}

const isNum = (x: Value): x is number => typeof x === "number";
function num(v: Value | Value[]): number {
  if (Array.isArray(v)) throw new Fail(E.VALUE);
  if (v instanceof XlError) throw new Fail(v);
  if (v === null || v === "") return 0;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number") return v;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Fail(E.VALUE);
  return n;
}
function text(v: Value | Value[]): string {
  if (Array.isArray(v)) throw new Fail(E.VALUE);
  if (v instanceof XlError) throw new Fail(v);
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return String(v);
}
function compare(a: Value, op: string, b: Value): boolean {
  for (const x of [a, b]) if (x instanceof XlError) throw new Fail(x);
  if (a === null) a = typeof b === "string" ? "" : 0;
  if (b === null) b = typeof a === "string" ? "" : 0;
  if (typeof a === "boolean") a = Number(a);
  if (typeof b === "boolean") b = Number(b);
  if (typeof a === "string" && typeof b === "string") { a = a.toLowerCase(); b = b.toLowerCase(); }
  else if (typeof a === "string" !== (typeof b === "string")) { [a, b] = typeof a === "string" ? [1, 0] : [0, 1]; }
  const x = a as number, y = b as number;
  return { "=": x === y, "<>": x !== y, "<": x < y, ">": x > y, "<=": x <= y, ">=": x >= y }[op] as boolean;
}

type Arg = Value | Value[];
function flat(args: Arg[]): { rng: Value[]; direct: Value[] } {
  const rng: Value[] = [], direct: Value[] = [];
  for (const a of args) Array.isArray(a) ? rng.push(...a) : direct.push(a);
  for (const x of [...rng, ...direct]) if (x instanceof XlError) throw new Fail(x);
  return { rng, direct };
}
function numbers(args: Arg[]): number[] {
  const { rng, direct } = flat(args);
  return [...rng.filter(isNum), ...direct.map(num)];
}
const FUNCS: Record<string, (a: Arg[]) => Value> = {
  SUM: (a) => numbers(a).reduce((s, x) => s + x, 0),
  AVERAGE: (a) => { const n = numbers(a); if (!n.length) throw new Fail(E.DIV0); return n.reduce((s, x) => s + x, 0) / n.length; },
  MIN: (a) => { const n = numbers(a); return n.length ? Math.min(...n) : 0; },
  MAX: (a) => { const n = numbers(a); return n.length ? Math.max(...n) : 0; },
  COUNT: (a) => { const { rng, direct } = flat(a); return rng.filter(isNum).length + direct.length; },
  COUNTA: (a) => { const { rng, direct } = flat(a); return rng.filter((x) => x !== null && x !== "").length + direct.length; },
  COUNTBLANK: (a) => flat(a).rng.filter((x) => x === null || x === "").length,
  ROUND: (a) => { if (a.length !== 2) throw new Fail(E.VALUE); const n = num(a[0]), f = 10 ** Math.trunc(num(a[1])); return (Math.sign(n) || 1) * Math.floor(Math.abs(n) * f + 0.5) / f; },
  COUNTIF: (a) => {
    if (a.length !== 2 || !Array.isArray(a[0])) throw new Fail(E.VALUE);
    let op = "=", target: Value = a[1] as Value;
    if (typeof target === "string") {
      const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(target)!;
      op = m[1] ?? "=";
      const n = Number(m[2]);
      target = m[2].trim() !== "" && !Number.isNaN(n) ? n : m[2];
    }
    let c = 0;
    for (const x of a[0]) {
      if (x === null || x instanceof XlError) continue;
      if (isNum(target) !== isNum(x)) { if (op === "<>") c++; continue; }
      if (compare(x, op, target)) c++;
    }
    return c;
  },
};

class Parser {
  toks: Tok[] = [];
  i = 0;
  constructor(src: string, private sheet: Sheet, private stack: string[]) {
    let pos = 0;
    while (pos < src.length) {
      if (src.slice(pos).trim() === "") break;
      TOKEN.lastIndex = pos;
      const m = TOKEN.exec(src);
      if (!m) throw new Fail(E.NAME);
      const kinds: Tok["k"][] = ["num", "str", "range", "func", "ref", "op"];
      const idx = kinds.findIndex((_, n) => m[n + 1] !== undefined);
      this.toks.push({ k: kinds[idx], v: m[idx + 1] });
      pos = TOKEN.lastIndex;
    }
  }
  peek(): Tok { return this.toks[this.i] ?? { k: "end", v: "" }; }
  take(): Tok { const t = this.peek(); this.i++; return t; }
  isOp(...ops: string[]) { const t = this.peek(); return t.k === "op" && ops.includes(t.v); }
  expect(op: string) { const t = this.take(); if (t.k !== "op" || t.v !== op) throw new Fail(E.VALUE); }
  parse(): Arg { const v = this.comparison(); if (this.peek().k !== "end") throw new Fail(E.VALUE); return v; }
  comparison(): Arg { let l = this.concat(); while (this.isOp("=", "<>", "<", ">", "<=", ">=")) { const op = this.take().v; l = compare(l as Value, op, this.concat() as Value); } return l; }
  concat(): Arg { let l = this.additive(); while (this.isOp("&")) { this.take(); l = text(l) + text(this.additive()); } return l; }
  additive(): Arg { let l = this.term(); while (this.isOp("+", "-")) { const op = this.take().v; const r = num(this.term()); l = op === "+" ? num(l) + r : num(l) - r; } return l; }
  term(): Arg {
    let l = this.power();
    while (this.isOp("*", "/")) {
      const op = this.take().v; const r = num(this.power());
      if (op === "/") { if (r === 0) throw new Fail(E.DIV0); l = num(l) / r; } else l = num(l) * r;
    }
    return l;
  }
  power(): Arg { let b = this.unary(); while (this.isOp("^")) { this.take(); b = num(b) ** num(this.unary()); if (!Number.isFinite(b as number)) throw new Fail(E.VALUE); } return b; }
  unary(): Arg { if (this.isOp("-", "+")) { const op = this.take().v; const v = num(this.unary()); return op === "-" ? -v : v; } return this.postfix(); }
  postfix(): Arg { let v = this.primary(); while (this.isOp("%")) { this.take(); v = num(v) / 100; } return v; }
  primary(): Arg {
    const t = this.take();
    switch (t.k) {
      case "num": return Number(t.v);
      case "str": return t.v.slice(1, -1).replace(/""/g, '"');
      case "ref": return this.sheet.cell(t.v, this.stack);
      case "range": return expandRange(t.v).map((r) => this.sheet.cell(r, this.stack));
      case "func": return this.call(t.v.toUpperCase());
      case "op": if (t.v === "(") { const v = this.comparison(); this.expect(")"); return v; }
    }
    throw new Fail(E.VALUE);
  }
  call(name: string): Arg {
    if (name !== "IF" && !FUNCS[name]) throw new Fail(E.NAME);
    this.expect("(");
    if (name === "IF") return this.callIf();
    const args: Arg[] = [];
    if (!this.isOp(")")) { args.push(this.comparison()); while (this.isOp(",")) { this.take(); args.push(this.comparison()); } }
    this.expect(")");
    return FUNCS[name](args);
  }
  callIf(): Arg {
    const cond = this.comparison() as Value;
    const starts: number[] = [];
    while (starts.length < 2 && this.isOp(",")) { this.take(); starts.push(this.i); this.skipArg(); }
    this.expect(")");
    const truthy = typeof cond === "boolean" ? cond : num(cond) !== 0;
    const at = starts[truthy ? 0 : 1];
    if (at === undefined) return truthy; // IF with the false branch omitted returns FALSE
    const saved = this.i;
    this.i = at;
    const v = this.comparison(); // only the chosen branch is evaluated, so the other cannot raise an error
    this.i = saved;
    return v;
  }
  skipArg() {
    let depth = 0;
    for (;;) {
      const t = this.peek();
      if (t.k === "end") throw new Fail(E.VALUE);
      if (t.k === "op" && t.v === "(") depth++;
      else if (t.k === "op" && t.v === ")") { if (depth === 0) return; depth--; }
      else if (t.k === "op" && t.v === "," && depth === 0) return;
      this.i++;
    }
  }
}

export class Sheet {
  raw: Record<string, string | number | null> = {};
  private cache = new Map<string, Value>();
  constructor(cells: Record<string, string | number | null | undefined>) {
    for (const [k, v] of Object.entries(cells)) {
      const p = parseRef(k);
      if (p && p[0] <= COL_MAX && p[1] <= ROW_MAX) this.raw[refName(...p)] = parseInput(v ?? null);
    }
  }
  cell(ref: string, stack: string[] = []): Value {
    const p = parseRef(ref);
    if (!p || p[0] > COL_MAX || p[1] > ROW_MAX) throw new Fail(E.REF);
    const key = refName(...p);
    if (stack.includes(key)) throw new Fail(E.CIRC);
    if (stack.length > 40) throw new Fail(E.REF);
    const hit = this.cache.get(key);
    if (hit !== undefined) { if (hit instanceof XlError && stack.length) throw new Fail(hit); return hit; }
    const raw = this.raw[key] ?? null;
    let val: Value;
    if (typeof raw === "string" && raw.startsWith("=")) {
      try {
        if (raw.length > MAX_LEN) throw new Fail(E.VALUE);
        const r = new Parser(raw.slice(1), this, [...stack, key]).parse();
        val = Array.isArray(r) ? E.VALUE : r;
      } catch (e) {
        if (e instanceof Fail) val = e.err; else if (e instanceof RangeError) val = E.VALUE; else throw e;
      }
    } else val = raw;
    this.cache.set(key, val);
    if (val instanceof XlError && stack.length) throw new Fail(val);
    return val;
  }
  value(ref: string): Value {
    try { return this.cell(ref); } catch (e) { if (e instanceof Fail) return e.err; throw e; }
  }
}

export function formatValue(v: Value): string {
  if (v === null) return "";
  if (v instanceof XlError) return v.code;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return Number.isInteger(v) ? v.toLocaleString("en-GB") : String(Math.round(v * 1e9) / 1e9);
  return v;
}

/** A plain-English hint for a spreadsheet error, used as formula feedback in the lab. */
export function explainError(v: Value): string | null {
  if (!(v instanceof XlError)) return null;
  const hints: Record<string, string> = {
    "#DIV/0!": "The formula divides by zero or by an empty cell, or AVERAGE found no numbers.",
    "#VALUE!": "The formula uses text where a number is needed, or its brackets or commas are wrong.",
    "#NAME?": "Excel does not recognise a function name. Check the spelling and that it is one the lab supports.",
    "#REF!": "A cell reference is outside the grid.",
    "#CIRC!": "The formula refers back to itself, directly or through other cells.",
  };
  return hints[v.code] ?? null;
}
