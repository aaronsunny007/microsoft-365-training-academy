import clsx from "clsx";
import { BarChart3, Bold, CheckCircle2, RotateCcw, Send, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, ProgressBar } from "@/components/ui/feedback";
import { Badge, Button } from "@/components/ui/primitives";
import { expandRange, explainError, formatValue, parseRef, refName, Sheet, XlError } from "@/lib/formula";
import type { CheckResult, ExcelConfig } from "@/lib/types";

type Pos = { c: number; r: number };
type Chart = { range: string; type: "column" | "bar" | "line" };
export interface LabState { cells: Record<string, string>; bold: string[]; chart: Chart | null }
export interface LabSubmit { cells: Record<string, string>; bold: string[]; chart: Chart | null }

const colLetter = (c: number) => refName(c, 1).replace(/\d+/, "");
const rangeOf = (a: Pos, b: Pos) => { const [c1, c2] = [Math.min(a.c, b.c), Math.max(a.c, b.c)], [r1, r2] = [Math.min(a.r, b.r), Math.max(a.r, b.r)]; return c1 === c2 && r1 === r2 ? refName(c1, r1) : `${refName(c1, r1)}:${refName(c2, r2)}`; };

export function initialState(cfg: ExcelConfig): LabState {
  return { cells: Object.fromEntries(Object.entries(cfg.dataset).map(([k, v]) => [k, String(v)])), bold: [], chart: null };
}

export function ExcelLab({ exerciseId, config, results, passed, busy, onSubmit, onRetry }: {
  exerciseId: string; config: ExcelConfig; results: CheckResult[] | null; passed: boolean; busy: boolean; onSubmit: (s: LabSubmit) => void; onRetry: () => void;
}) {
  const storageKey = `lab:${exerciseId}`;
  const [state, setState] = useState<LabState>(() => {
    try { const s = localStorage.getItem(storageKey); if (s) return JSON.parse(s) as LabState; } catch { /* ignore corrupt saved state */ }
    return initialState(config);
  });
  const [sel, setSel] = useState<Pos>({ c: 1, r: 1 });
  const [anchor, setAnchor] = useState<Pos>({ c: 1, r: 1 });
  const [edit, setEdit] = useState<string | null>(null);
  const dragging = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const [chartType, setChartType] = useState<Chart["type"]>("column");

  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* storage may be unavailable */ } }, [state, storageKey]);
  const sheet = useMemo(() => new Sheet(state.cells), [state.cells]);
  const selRef = refName(sel.c, sel.r);
  const selRange = rangeOf(anchor, sel);
  const raw = state.cells[selRef] ?? "";
  const value = sheet.value(selRef);
  const err = explainError(value);
  const cols = Math.min(config.cols, 26), rows = Math.min(config.rows, 60);

  const commit = useCallback((ref: string, text: string) => setState((s) => ({ ...s, cells: { ...s.cells, [ref]: text } })), []);
  const move = (dc: number, dr: number, extend = false) => {
    const n = { c: Math.max(1, Math.min(cols, sel.c + dc)), r: Math.max(1, Math.min(rows, sel.r + dr)) };
    setSel(n); if (!extend) setAnchor(n);
  };
  const finishEdit = (save: boolean, dc = 0, dr = 1) => {
    if (edit !== null && save) commit(selRef, edit);
    setEdit(null);
    move(dc, dr);
    gridRef.current?.focus();
  };
  const toggleBold = () => setState((s) => {
    const cells = expandRange(selRange.includes(":") ? selRange : `${selRange}:${selRange}`);
    const all = cells.every((x) => s.bold.includes(x));
    return { ...s, bold: all ? s.bold.filter((x) => !cells.includes(x)) : [...new Set([...s.bold, ...cells])] };
  });
  const onGridKey = (e: React.KeyboardEvent) => {
    if (edit !== null) return;
    const k = e.key;
    if (k === "ArrowDown") move(0, 1, e.shiftKey); else if (k === "ArrowUp") move(0, -1, e.shiftKey);
    else if (k === "ArrowLeft") move(-1, 0, e.shiftKey); else if (k === "ArrowRight") move(1, 0, e.shiftKey);
    else if (k === "Tab") move(e.shiftKey ? -1 : 1, 0);
    else if (k === "Enter" || k === "F2") setEdit(raw);
    else if (k === "Delete" || k === "Backspace") { for (const x of expandRange(selRange.includes(":") ? selRange : `${selRange}:${selRange}`)) commit(x, ""); }
    else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "b") toggleBold();
    else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { setEdit(k); }
    else return;
    e.preventDefault();
  };
  const reset = () => { setState(initialState(config)); setEdit(null); setSel({ c: 1, r: 1 }); setAnchor({ c: 1, r: 1 }); onRetry(); };
  const chartData = useMemo(() => {
    if (!state.chart) return [];
    return expandRange(state.chart.range).map((ref) => {
      const p = parseRef(ref)!; const v = sheet.value(ref);
      const label = sheet.value(refName(1, p[1]));
      return { name: String(typeof label === "string" || typeof label === "number" ? label : ref), value: typeof v === "number" ? v : 0 };
    });
  }, [state.chart, sheet]);
  const inRange = (c: number, r: number) => { const [c1, c2] = [Math.min(anchor.c, sel.c), Math.max(anchor.c, sel.c)], [r1, r2] = [Math.min(anchor.r, sel.r), Math.max(anchor.r, sel.r)]; return c >= c1 && c <= c2 && r >= r1 && r <= r2; };
  const submit = () => onSubmit({ cells: Object.fromEntries(Object.entries(state.cells).filter(([, v]) => v !== "")), bold: state.bold, chart: state.chart });

  return (
    <div className="@container overflow-hidden rounded-2xl border border-sage bg-ivory shadow-lift" data-testid="excel-lab">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage bg-sage-100 px-5 py-3">
        <div><p className="font-display text-lg text-ink">Interactive spreadsheet lab <Badge tone="ok" className="ml-1">Simulation</Badge></p><p className="text-xs text-ink-soft">A simplified practice sheet inside this website. It is not Microsoft Excel and does not open real files.</p></div>
        {passed && <Badge tone="ok"><CheckCircle2 className="size-3.5" aria-hidden />Exercise passed</Badge>}
      </div>
      <div className="grid grid-cols-1 gap-0 @3xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 p-5">
          <p className="text-sm"><strong>Scenario:</strong> {config.scenario}</p>
          <p className="mb-3 text-sm text-ink-soft"><strong>Objective:</strong> {config.objective}</p>
          <div className="mb-2 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Spreadsheet tools">
            <label className="sr-only" htmlFor="namebox">Selected cell</label>
            <input id="namebox" readOnly value={selRange} className="h-9 w-24 rounded-md border border-line-strong bg-stone/50 px-2 text-center font-mono text-sm font-medium" />
            <Button size="sm" variant="secondary" onClick={toggleBold} aria-pressed={state.bold.includes(selRef)} aria-label="Bold (Ctrl+B)"><Bold className="size-4" aria-hidden /></Button>
            {config.chart && (<><select aria-label="Chart type" value={chartType} onChange={(e) => setChartType(e.target.value as Chart["type"])} className="h-9 rounded-md border border-line-strong bg-white px-2 text-sm"><option value="column">Column chart</option><option value="bar">Bar chart</option><option value="line">Line chart</option></select>
              <Button size="sm" variant="secondary" onClick={() => setState((s) => ({ ...s, chart: { range: selRange, type: chartType } }))}><BarChart3 className="size-4" aria-hidden />Create chart from {selRange}</Button></>)}
            <Button size="sm" variant="ghost" onClick={reset}><RotateCcw className="size-4" aria-hidden />Reset exercise</Button>
          </div>
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-line-strong bg-white px-3 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-200">
            <span className="select-none border-r border-line pr-3 font-display text-base italic text-sage-700" aria-hidden>fx</span>
            <input aria-label="Formula bar" value={edit ?? raw} spellCheck={false} onFocus={() => edit === null && setEdit(raw)}
              onChange={(e) => setEdit(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); finishEdit(true); } if (e.key === "Escape") finishEdit(false, 0, 0); }}
              className="h-10 flex-1 bg-transparent font-mono text-sm outline-none focus-visible:outline-none" />
          </div>
          <p className="mb-2 min-h-5 text-xs" aria-live="polite" data-testid="formula-feedback">
            {err ? <span className="text-bad">{selRef}: {String(value)} — {err}</span> : raw.startsWith("=") ? <span className="text-ink-soft">{selRef} = <strong>{formatValue(value)}</strong></span> : <span className="text-ink-muted">Select a cell, type a value or start a formula with =. Press Enter to confirm.</span>}
          </p>
          <div ref={gridRef} role="grid" aria-label="Practice spreadsheet" aria-rowcount={rows} aria-colcount={cols} tabIndex={0} onKeyDown={onGridKey} onMouseUp={() => (dragging.current = false)} onMouseLeave={() => (dragging.current = false)}
            className="max-h-[420px] overflow-auto rounded-lg border border-line-strong bg-white select-none focus:outline-offset-0">
            <table className="border-collapse text-sm" style={{ tableLayout: "fixed", width: 40 + Array.from({ length: cols }, (_, i) => (config.widths?.[colLetter(i + 1)] ?? 9) * 8 + 16).reduce((a, b) => a + b, 0) }}>
              <thead><tr><th className="sticky left-0 top-0 z-20 w-10 border border-line-strong bg-stone" scope="col"><span className="sr-only">Row</span></th>
                {Array.from({ length: cols }, (_, i) => <th key={i} scope="col" style={{ width: (config.widths?.[colLetter(i + 1)] ?? 9) * 8 + 16 }} className={clsx("sticky top-0 z-10 h-7 border border-line-strong text-xs font-semibold", sel.c === i + 1 ? "bg-sage text-ink" : "bg-stone text-ink-muted")}>{colLetter(i + 1)}</th>)}</tr></thead>
              <tbody>{Array.from({ length: rows }, (_, ri) => { const r = ri + 1; return (
                <tr key={r}><th scope="row" className={clsx("sticky left-0 z-10 h-7 w-10 border border-line-strong text-xs font-semibold", sel.r === r ? "bg-sage text-ink" : "bg-stone text-ink-muted")}>{r}</th>
                  {Array.from({ length: cols }, (_, ci) => {
                    const c = ci + 1, ref = refName(c, r), v = sheet.value(ref), isSel = sel.c === c && sel.r === r, editing = isSel && edit !== null && document.activeElement?.getAttribute("aria-label") !== "Formula bar";
                    const isErr = v instanceof XlError;
                    return (
                      <td key={c} role="gridcell" aria-selected={isSel} aria-label={`${ref}, ${v === null ? "empty" : formatValue(v)}`} data-ref={ref}
                        onMouseDown={(e) => { if (edit !== null) finishEdit(true, 0, 0); const p = { c, r }; setSel(p); if (!e.shiftKey) setAnchor(p); dragging.current = true; gridRef.current?.focus(); }}
                        onMouseEnter={() => dragging.current && setSel({ c, r })} onDoubleClick={() => setEdit(state.cells[ref] ?? "")}
                        className={clsx("relative h-7 max-w-0 truncate border border-line px-1.5 tabular-nums", isSel ? "outline outline-2 -outline-offset-1 outline-sage-700" : inRange(c, r) && "bg-sage-100",
                          typeof v === "number" ? "text-right" : "text-left", state.bold.includes(ref) && "font-bold", isErr && "text-bad")}>
                        {editing ? <input autoFocus value={edit ?? ""} spellCheck={false} aria-label={`Editing ${ref}`} onChange={(e) => setEdit(e.target.value)} onBlur={() => edit !== null && finishEdit(true, 0, 0)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); finishEdit(true, 0, 1); } else if (e.key === "Tab") { e.preventDefault(); finishEdit(true, e.shiftKey ? -1 : 1, 0); } else if (e.key === "Escape") { e.preventDefault(); finishEdit(false, 0, 0); } e.stopPropagation(); }}
                          className="absolute inset-0 z-10 w-full bg-white px-1.5 font-mono text-sm outline outline-2 outline-sage-700" /> : formatValue(v)}
                      </td>);
                  })}</tr>); })}</tbody>
            </table>
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">Keyboard: arrow keys move, type to enter, Enter to confirm, F2 to edit, Delete to clear, Ctrl+B for bold.</p>
          {state.chart && (
            <figure className="mt-4 rounded-2xl border border-line bg-ivory p-4" aria-label={`Chart of ${state.chart.range}`}>
              <figcaption className="mb-2 text-sm font-medium">Chart of {state.chart.range} <button className="ml-2 text-xs font-normal underline" onClick={() => setState((s) => ({ ...s, chart: null }))}>Remove chart</button></figcaption>
              <div className="h-56" role="img" aria-label={`${state.chart.type} chart: ${chartData.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
                <ResponsiveContainer width="100%" height="100%">
                  {state.chart.type === "line" ? <LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#526b91" strokeWidth={2} /></LineChart>
                    : <BarChart data={chartData} layout={state.chart.type === "bar" ? "vertical" : "horizontal"}><CartesianGrid strokeDasharray="3 3" />{state.chart.type === "bar" ? (<><XAxis type="number" /><YAxis type="category" dataKey="name" width={70} /></>) : (<><XAxis dataKey="name" /><YAxis /></>)}<Tooltip /><Bar isAnimationActive={false} dataKey="value" fill="#526b91" radius={[3, 3, 0, 0]} /></BarChart>}
                </ResponsiveContainer>
              </div>
            </figure>
          )}
        </div>
        <aside className="border-t border-line bg-surface p-5 @3xl:border-l @3xl:border-t-0" aria-label="Instructions and feedback">
          <h3 className="text-xl">Instructions</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">{config.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <div className="mt-4 flex flex-wrap gap-2"><Button onClick={submit} loading={busy}><Send className="size-4" aria-hidden />Check my work</Button></div>
          {results && (
            <div className="mt-5" aria-live="polite" data-testid="lab-results">
              <div className="mb-3"><div className="mb-1 flex justify-between text-xs text-ink-soft"><span>Checks passed</span><span className="font-mono">{results.filter((r) => r.passed).length}/{results.length}</span></div><ProgressBar tone={results.every((r) => r.passed) ? "ok" : "brand"} value={(results.filter((r) => r.passed).length / Math.max(1, results.length)) * 100} label="Checks passed" /></div>
              <Alert kind={results.every((r) => r.passed) ? "success" : "warning"} title={results.every((r) => r.passed) ? "All checks passed" : `${results.filter((r) => r.passed).length} of ${results.length} checks passed`}>
                {results.every((r) => r.passed) ? "Well done. You can now complete this lesson." : "Read the feedback below, fix your sheet and check again. You can retry as many times as you like."}
              </Alert>
              <ul className="mt-3 space-y-2">{results.map((r) => (
                <li key={r.id} className="flex gap-2 text-sm">{r.passed ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-label="Passed" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-bad" aria-label="Not passed" />}
                  <span><span className="font-medium">{r.description}</span>{!r.passed && <span className="block text-xs text-ink-soft">{r.feedback}</span>}</span></li>))}</ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

