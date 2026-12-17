import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, CheckCircle2, ListOrdered, XCircle } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import type { LabSubmit } from "@/features/excel/ExcelLab";
import { Alert, Skeleton, useToast } from "@/components/ui/feedback";
import { Badge, Button, CheckField } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import type { CheckResult, Exercise, ExerciseResult } from "@/lib/types";

// Lazy: keeps the charting library out of the main bundle until a spreadsheet exercise is shown.
const ExcelLab = lazy(() => import("@/features/excel/ExcelLab").then((m) => ({ default: m.ExcelLab })));

function useSubmit(exerciseId: string, lessonId: string) {
  const toast = useToast();
  const qc = useQueryClient();
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const m = useMutation({
    mutationFn: (body: unknown) => api.post<ExerciseResult>(`/exercises/${exerciseId}/submissions`, body),
    onSuccess: (r) => { setResult(r); qc.invalidateQueries({ queryKey: ["lesson", lessonId] }); r.passed ? toast.success(r.preview ? "Checks passed (preview, nothing saved)." : "Exercise passed. Well done!") : toast.error("Some checks did not pass yet. See the feedback."); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { result, submit: m.mutate, busy: m.isPending, clear: () => setResult(null) };
}

export function ExerciseRunner({ exercise, lessonId }: { exercise: Exercise; lessonId: string }) {
  const s = useSubmit(exercise.id, lessonId);
  const passed = exercise.passed || Boolean(s.result?.passed);
  return (
    <section aria-labelledby={`ex-${exercise.id}`} className="space-y-2">
      <p className="eyebrow">Practise</p><h2 id={`ex-${exercise.id}`} className="text-2xl">Practical exercise: {exercise.title}</h2>
      {exercise.kind === "excel" && (
        <Suspense fallback={<Skeleton className="h-[460px] rounded-2xl" />}><ExcelLab exerciseId={exercise.id} config={exercise.config} results={s.result?.results ?? null} passed={passed} busy={s.busy} onRetry={s.clear}
          onSubmit={(l: LabSubmit) => s.submit({ cells: l.cells, bold: l.bold, chart: l.chart })} /></Suspense>
      )}
      {exercise.kind === "sequence" && <SequenceExercise exercise={exercise} passed={passed} result={s.result?.results ?? null} busy={s.busy} onSubmit={(order) => s.submit({ order })} />}
      {exercise.kind === "checklist" && <ChecklistExercise exercise={exercise} passed={passed} busy={s.busy} onSubmit={(checked) => s.submit({ checked })} result={s.result} />}
    </section>
  );
}

function SequenceExercise({ exercise, passed, result, busy, onSubmit }: { exercise: Extract<Exercise, { kind: "sequence" }>; passed: boolean; result: CheckResult[] | null; busy: boolean; onSubmit: (order: string[]) => void }) {
  const [items, setItems] = useState(exercise.config.items);
  const move = (i: number, d: number) => setItems((arr) => { const n = [...arr]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  return (
    <div className="rounded-xl border border-brand-200 bg-ivory p-5 shadow-card">
      <p className="flex items-center gap-2 font-medium"><ListOrdered className="size-5 text-brand-600" aria-hidden />{exercise.config.prompt}{passed && <Badge tone="ok">Passed</Badge>}</p>
      <p className="mt-1 text-sm text-ink-soft">Use the arrow buttons to move each step to the right position, then check your order.</p>
      <ol className="mt-3 space-y-2" aria-label="Steps to put in order">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface p-2 text-sm">
            <span className="grid size-6 place-items-center rounded-full bg-ink font-mono text-xs font-medium text-ivory" aria-hidden>{i + 1}</span><span className="flex-1">{it.text}</span>
            <button className="rounded-full p-1.5 hover:bg-stone disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move up: ${it.text}`}><ArrowUp className="size-4" /></button>
            <button className="rounded-full p-1.5 hover:bg-stone disabled:opacity-30" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move down: ${it.text}`}><ArrowDown className="size-4" /></button>
          </li>))}
      </ol>
      <Button className="mt-3" loading={busy} onClick={() => onSubmit(items.map((i) => i.id))}>Check my order</Button>
      {result && (
        <div className="mt-3" aria-live="polite"><Alert kind={result.every((r) => r.passed) ? "success" : "warning"} title={result.every((r) => r.passed) ? "Correct order" : `${result.filter((r) => r.passed).length} of ${result.length} steps are in the right place`}>
          {!result.every((r) => r.passed) && "Steps that are not in the right place are marked below. Move them and check again."}</Alert>
          <ul className="mt-2 space-y-1 text-sm">{result.map((r, i) => <li key={r.id} className="flex items-center gap-2">{r.passed ? <CheckCircle2 className="size-4 text-ok" aria-label="Correct position" /> : <XCircle className="size-4 text-bad" aria-label="Wrong position" />}Position {i + 1}: {r.passed ? "correct" : "not the right step for this position"}</li>)}</ul></div>
      )}
    </div>
  );
}

function ChecklistExercise({ exercise, passed, busy, onSubmit, result }: { exercise: Extract<Exercise, { kind: "checklist" }>; passed: boolean; busy: boolean; onSubmit: (c: string[]) => void; result: ExerciseResult | null }) {
  const key = `check:${exercise.id}`;
  const [checked, setChecked] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(key) ?? "[]"); } catch { return []; } });
  const toggle = (id: string) => setChecked((c) => { const n = c.includes(id) ? c.filter((x) => x !== id) : [...c, id]; localStorage.setItem(key, JSON.stringify(n)); return n; });
  const all = checked.length === exercise.config.items.length;
  return (
    <div className="rounded-xl border border-brand-200 bg-ivory p-5 shadow-card">
      <p className="text-sm text-ink-soft">{exercise.config.intro} {passed && <Badge tone="ok">Self-check recorded</Badge>}</p>
      <fieldset className="mt-3 space-y-2"><legend className="sr-only">{exercise.title}</legend>
        {exercise.config.items.map((i) => <CheckField key={i.id} label={i.text} checked={checked.includes(i.id)} onChange={() => toggle(i.id)} />)}</fieldset>
      <div className="mt-4 flex items-center gap-3"><Button loading={busy} disabled={!all} onClick={() => onSubmit(checked)}>Record my self-check</Button>{!all && <span className="text-xs text-ink-muted">Tick every item to continue.</span>}</div>
      {result?.passed && <Alert className="mt-3" kind="success" title="Self-check recorded">This practical task is marked complete. A trainer can see that it was self-checked.</Alert>}
    </div>
  );
}
