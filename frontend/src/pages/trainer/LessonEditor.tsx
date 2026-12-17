import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, ConfirmDialog, EmptyState, ErrorState, Modal, PageSkeleton, useToast } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Badge, Button, Card, CheckField, LinkButton, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { api, ApiError, errorMessage } from "@/lib/api";
import { fmtBytes } from "@/lib/format";
import type { Block, TrainerLesson } from "@/lib/types";

const BLOCK_LABELS: Record<Block["type"], string> = {
  heading: "Heading", text: "Paragraph", steps: "Numbered steps", callout: "Callout", image: "Image", diagram: "Diagram (flow of steps)", video: "Video link", link: "Link", task: "Practice task", table: "Table", example: "Worked example",
};
const lines = (s: string) => s.split("\n");
const clean = (b: Block): Block => {
  const o: Block = { ...b };
  if (o.items) o.items = o.items.map((x) => x.trim()).filter(Boolean);
  if (o.headers) o.headers = o.headers.map((x) => x.trim()).filter(Boolean);
  if (o.rows) o.rows = o.rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
  for (const k of ["text", "title", "url", "alt", "caption", "label"] as const) if (typeof o[k] === "string") o[k] = o[k]!.trim() || undefined;
  return o;
};
const fresh = (type: Block["type"]): Block => ({ type, ...(type === "heading" ? { level: 2 } : {}), ...(type === "callout" ? { variant: "info" as const } : {}), ...(["steps", "diagram", "task"].includes(type) ? { items: [""] } : {}), ...(type === "table" ? { headers: ["Column 1", "Column 2"], rows: [["", ""]] } : {}) });

function BlockFields({ b, set }: { b: Block; set: (p: Partial<Block>) => void }) {
  const list = (label: string, hint: string) => <TextArea label={label} hint={hint} rows={4} value={(b.items ?? []).join("\n")} onChange={(e) => set({ items: lines(e.target.value) })} />;
  switch (b.type) {
    case "heading": return <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_140px]"><TextField label="Heading text" value={b.text ?? ""} onChange={(e) => set({ text: e.target.value })} /><SelectField label="Size" value={b.level ?? 2} onChange={(e) => set({ level: Number(e.target.value) })}><option value={2}>Section</option><option value={3}>Sub-section</option></SelectField></div>;
    case "text": return <TextArea label="Paragraph" rows={4} value={b.text ?? ""} onChange={(e) => set({ text: e.target.value })} />;
    case "example": return <><TextField label="Title (optional)" value={b.title ?? ""} onChange={(e) => set({ title: e.target.value })} /><TextArea label="Example" rows={4} className="mt-3" value={b.text ?? ""} onChange={(e) => set({ text: e.target.value })} /></>;
    case "callout": return <><div className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]"><SelectField label="Style" value={b.variant ?? "info"} onChange={(e) => set({ variant: e.target.value as Block["variant"] })}><option value="info">Information</option><option value="tip">Tip</option><option value="warning">Warning</option></SelectField><TextField label="Title (optional)" value={b.title ?? ""} onChange={(e) => set({ title: e.target.value })} /></div><TextArea label="Message" rows={3} className="mt-3" value={b.text ?? ""} onChange={(e) => set({ text: e.target.value })} /></>;
    case "steps": return <><TextField label="Title (optional)" value={b.title ?? ""} onChange={(e) => set({ title: e.target.value })} /><div className="mt-3">{list("Steps", "One step per line.")}</div></>;
    case "task": return <><TextField label="Title (optional)" value={b.title ?? ""} onChange={(e) => set({ title: e.target.value })} /><div className="mt-3">{list("Task items", "One item per line.")}</div></>;
    case "diagram": return <><TextField label="Title (optional)" value={b.title ?? ""} onChange={(e) => set({ title: e.target.value })} /><div className="mt-3">{list("Stages", "One stage per line, in order.")}</div></>;
    case "image": return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField label="Image address" hint="https:// or a path on this site" value={b.url ?? ""} onChange={(e) => set({ url: e.target.value })} /><TextField label="Alternative text" hint="Describe the image for screen readers" value={b.alt ?? ""} onChange={(e) => set({ alt: e.target.value })} /><TextField label="Caption (optional)" className="sm:col-span-2" value={b.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} /></div>;
    case "video": return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField label="Video address" hint="https:// link" value={b.url ?? ""} onChange={(e) => set({ url: e.target.value })} /><TextField label="Title" value={b.title ?? ""} onChange={(e) => set({ title: e.target.value })} /><TextField label="Caption (optional)" className="sm:col-span-2" value={b.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} /></div>;
    case "link": return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField label="Link address" hint="https:// link" value={b.url ?? ""} onChange={(e) => set({ url: e.target.value })} /><TextField label="Link text" value={b.label ?? ""} onChange={(e) => set({ label: e.target.value })} /><TextField label="Description (optional)" className="sm:col-span-2" value={b.text ?? ""} onChange={(e) => set({ text: e.target.value })} /></div>;
    case "table": return <><TextField label="Column headings" hint="Separate with commas" value={(b.headers ?? []).join(", ")} onChange={(e) => set({ headers: e.target.value.split(",").map((s) => s.trimStart()) })} /><TextArea label="Rows" hint="One row per line. Separate cells with a | character." rows={4} className="mt-3" value={(b.rows ?? []).map((r) => r.join(" | ")).join("\n")} onChange={(e) => set({ rows: lines(e.target.value).map((l) => l.split("|").map((c) => c.trimStart())) })} /></>;
  }
}

const TEMPLATES: Record<string, string> = {
  checklist: JSON.stringify({ intro: "Tick each step when you have done it in the real application.", items: [{ id: "a", text: "First step" }, { id: "b", text: "Second step" }] }, null, 2),
  sequence: JSON.stringify({ prompt: "Put these steps in the correct order.", items: [{ id: "a", text: "First step" }, { id: "b", text: "Second step" }, { id: "c", text: "Third step" }] }, null, 2),
  excel: JSON.stringify({ objective: "Add up the sales.", scenario: "You have four monthly sales figures.", instructions: ["Click cell B6.", "Type =SUM(B2:B5) and press Enter."], dataset: { A1: "Month", B1: "Sales", A2: "Jan", B2: 120, A3: "Feb", B3: 95, A4: "Mar", B4: 140, A5: "Apr", B5: 110 }, rows: 8, cols: 4, chart: false,
    checks: [{ id: "total", type: "value", cell: "B6", expected: 465, description: "B6 shows the total sales (465)." }, { id: "fn", type: "function", cell: "B6", function: "SUM", description: "B6 uses the SUM function." }] }, null, 2),
};

export default function LessonEditor() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const key = ["editor-lesson", id];
  const { data, error, isLoading, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<TrainerLesson>(`/trainer/lessons/${id}`) });
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} retry={refetch} />;
  return <Editor lesson={data} reload={() => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ["editor-course", data.course_id] }); }} />;
}

function Editor({ lesson, reload }: { lesson: TrainerLesson; reload: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState(lesson.title);
  const [summary, setSummary] = useState(lesson.summary);
  const [minutes, setMinutes] = useState(String(lesson.estimated_minutes));
  const [required, setRequired] = useState(lesson.required);
  const [objectives, setObjectives] = useState(lesson.objectives.join("\n"));
  const [blocks, setBlocks] = useState<Block[]>(lesson.content);
  const [dirty, setDirty] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const touch = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setDirty(true); };

  const save = useMutation({
    mutationFn: () => api.patch(`/trainer/lessons/${lesson.id}`, { title: title.trim(), summary: summary.trim(), estimated_minutes: Number(minutes) || 10, required, objectives: objectives.split("\n").map((s) => s.trim()).filter(Boolean), content: blocks.map(clean) }),
    onSuccess: () => { setDirty(false); setFieldErrors([]); toast.success("Lesson saved."); reload(); },
    onError: (e) => { setFieldErrors(e instanceof ApiError && e.details ? e.details.map((d) => `${d.field.replace(/^body\./, "")}: ${d.message}`) : [errorMessage(e)]); toast.error("The lesson could not be saved. Check the highlighted message."); },
  });
  const setBlock = (i: number, p: Partial<Block>) => { setBlocks((bs) => bs.map((b, j) => (j === i ? { ...b, ...p } : b))); setDirty(true); };
  const moveBlock = (i: number, d: -1 | 1) => { setBlocks((bs) => { const n = [...bs]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; }); setDirty(true); };
  const [newType, setNewType] = useState<Block["type"]>("text");

  return (
    <>
      <PageHeader title={`Edit lesson: ${lesson.title}`} crumbs={[{ label: "My courses", to: "/trainer/courses" }, { label: "Course", to: `/trainer/courses/${lesson.course_id}?tab=content` }, { label: "Lesson" }]}
        actions={<><LinkButton variant="secondary" to={`/learn/${lesson.id}`}>Preview</LinkButton><Button loading={save.isPending} disabled={!dirty} onClick={() => save.mutate()}>Save lesson</Button></>} />
      {dirty && <p className="mb-3 text-sm text-warn" role="status">You have unsaved changes to the lesson text and content blocks.</p>}
      {fieldErrors.length > 0 && <Alert kind="error" className="mb-4" title="Please fix these problems"><ul className="list-disc pl-5">{fieldErrors.map((m) => <li key={m}>{m}</li>)}</ul></Alert>}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <h2 className="text-base">Lesson details</h2>
            <TextField label="Lesson title" value={title} onChange={(e) => touch(setTitle)(e.target.value)} />
            <TextField label="Summary" value={summary} onChange={(e) => touch(setSummary)(e.target.value)} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><TextField label="Estimated minutes" type="number" min={1} max={240} value={minutes} onChange={(e) => touch(setMinutes)(e.target.value)} /><CheckField className="self-end pb-2" label="Required for course completion" checked={required} onChange={(e) => touch(setRequired)(e.target.checked)} /></div>
            <TextArea label="Learning objectives" hint="One per line, up to 6." rows={3} value={objectives} onChange={(e) => touch(setObjectives)(e.target.value)} />
          </Card>
          <section aria-labelledby="blocks-h">
            <h2 id="blocks-h" className="mb-2 text-base">Lesson content</h2>
            {blocks.length === 0 && <EmptyState title="No content yet">Add headings, paragraphs, steps and more. Learners see the blocks in this order.</EmptyState>}
            <ol className="space-y-3">
              {blocks.map((b, i) => (
                <li key={i}><Card className="p-4" aria-label={`Block ${i + 1}: ${BLOCK_LABELS[b.type]}`}>
                  <div className="mb-3 flex items-center justify-between gap-2"><Badge tone="brand">{i + 1}. {BLOCK_LABELS[b.type]}</Badge>
                    <div className="flex"><Button size="sm" variant="ghost" disabled={i === 0} aria-label={`Move block ${i + 1} up`} onClick={() => moveBlock(i, -1)}><ArrowUp className="size-4" /></Button><Button size="sm" variant="ghost" disabled={i === blocks.length - 1} aria-label={`Move block ${i + 1} down`} onClick={() => moveBlock(i, 1)}><ArrowDown className="size-4" /></Button>
                      <Button size="sm" variant="ghost" aria-label={`Delete block ${i + 1}`} onClick={() => { setBlocks((bs) => bs.filter((_, j) => j !== i)); setDirty(true); }}><Trash2 className="size-4 text-bad" /></Button></div></div>
                  <BlockFields b={b} set={(p) => setBlock(i, p)} />
                </Card></li>
              ))}
            </ol>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <SelectField label="Block type" value={newType} onChange={(e) => setNewType(e.target.value as Block["type"])}>{(Object.keys(BLOCK_LABELS) as Block["type"][]).map((t) => <option key={t} value={t}>{BLOCK_LABELS[t]}</option>)}</SelectField>
              <Button variant="secondary" onClick={() => { setBlocks((bs) => [...bs, fresh(newType)]); setDirty(true); }}><Plus className="size-4" aria-hidden />Add block</Button>
            </div>
          </section>
        </div>
        <div className="space-y-5">
          <Resources lesson={lesson} reload={reload} />
          <Exercises lesson={lesson} reload={reload} />
          <Card className="p-5">
            <h2 className="text-base">Knowledge checks</h2>
            <p className="mt-1 text-sm text-ink-soft">Short quizzes shown at the end of this lesson.</p>
            <ul className="mt-3 space-y-2 text-sm">{lesson.quizzes.map((q) => <li key={q.id} className="flex items-center justify-between"><Link to={`/trainer/quizzes/${q.id}`}>{q.title}</Link><span className="text-ink-muted">{q.questions} questions</span></li>)}{lesson.quizzes.length === 0 && <li className="text-ink-muted">None yet.</li>}</ul>
            <LinkButton className="mt-3" size="sm" variant="secondary" to={`/trainer/quizzes/new?course=${lesson.course_id}&lesson=${lesson.id}`}><Plus className="size-4" aria-hidden />Add knowledge check</LinkButton>
            {dirty && <p className="mt-2 text-xs text-warn">Save the lesson first so you do not lose your edits.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}

function Resources({ lesson, reload }: { lesson: TrainerLesson; reload: () => void }) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"file" | "link" | null>(null);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [del, setDel] = useState<string | null>(null);
  const close = () => { setMode(null); setName(""); setUrl(""); setErr(""); };
  const add = useMutation({
    mutationFn: () => {
      if (mode === "link") return api.post(`/trainer/lessons/${lesson.id}/resources/link`, { name, url });
      const f = fileRef.current?.files?.[0];
      if (!f) throw new Error("Choose a file to upload.");
      const fd = new FormData();
      fd.append("file", f);
      if (name.trim()) fd.append("name", name.trim());
      return api.upload(`/trainer/lessons/${lesson.id}/resources/file`, fd);
    },
    onSuccess: () => { toast.success("Resource added."); close(); reload(); },
    onError: (e) => setErr(errorMessage(e)),
  });
  const remove = useMutation({ mutationFn: (rid: string) => api.del(`/trainer/resources/${rid}`), onSuccess: () => { setDel(null); reload(); }, onError: (e) => toast.error(errorMessage(e)) });
  return (
    <Card className="p-5">
      <h2 className="text-base">Resources</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {lesson.resources.map((r) => <li key={r.id} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate">{r.name}<span className="ml-1 text-xs text-ink-muted">{r.kind === "file" ? fmtBytes(r.size_bytes) : "link"}</span></span><Button size="sm" variant="ghost" aria-label={`Remove ${r.name}`} onClick={() => setDel(r.id)}><Trash2 className="size-4 text-bad" /></Button></li>)}
        {lesson.resources.length === 0 && <li className="text-ink-muted">No resources yet.</li>}
      </ul>
      <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" onClick={() => setMode("file")}>Upload file</Button><Button size="sm" variant="secondary" onClick={() => setMode("link")}>Add link</Button></div>
      <Modal open={mode !== null} onClose={close} title={mode === "link" ? "Add a link" : "Upload a file"}>
        <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(""); add.mutate(); }}>
          {err && <Alert kind="error">{err}</Alert>}
          {mode === "file" ? <div><label htmlFor="res-file" className="mb-1 block text-sm font-medium">File</label><input id="res-file" ref={fileRef} type="file" className="block w-full text-sm" /><p className="mt-1 text-xs text-ink-muted">Documents, spreadsheets, presentations, PDFs and images. Size limits apply.</p></div> : <TextField label="Link address" hint="Must start with https://" value={url} onChange={(e) => setUrl(e.target.value)} />}
          <TextField label={mode === "file" ? "Display name (optional)" : "Display name"} value={name} onChange={(e) => setName(e.target.value)} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" loading={add.isPending}>Add resource</Button></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!del} danger title="Remove resource?" confirmLabel="Remove" loading={remove.isPending} message="Learners will no longer see this resource." onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del)} />
    </Card>
  );
}

function Exercises({ lesson, reload }: { lesson: TrainerLesson; reload: () => void }) {
  const toast = useToast();
  const [edit, setEdit] = useState<{ id?: string; title: string; kind: string; json: string } | null>(null);
  const [err, setErr] = useState("");
  const [del, setDel] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (e: NonNullable<typeof edit>) => {
      let config: unknown;
      try { config = JSON.parse(e.json); } catch { throw new Error("The configuration is not valid JSON. Check for missing commas or quotes."); }
      const body = { title: e.title, kind: e.kind, config };
      return e.id ? api.put(`/trainer/exercises/${e.id}`, body) : api.post(`/trainer/lessons/${lesson.id}/exercises`, body);
    },
    onSuccess: () => { toast.success("Exercise saved."); setEdit(null); setErr(""); reload(); },
    onError: (e) => setErr(e instanceof ApiError && e.details?.length ? e.details.map((d) => d.message).join(" ") : errorMessage(e)),
  });
  const remove = useMutation({ mutationFn: (id: string) => api.del(`/trainer/exercises/${id}`), onSuccess: () => { setDel(null); reload(); }, onError: (e) => toast.error(errorMessage(e)) });
  return (
    <Card className="p-5">
      <h2 className="text-base">Practice exercises</h2>
      <p className="mt-1 text-sm text-ink-soft">Learners must pass every exercise before this lesson can be completed.</p>
      <ul className="mt-3 space-y-2 text-sm">
        {lesson.exercises.map((x) => <li key={x.id} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate">{x.title}<span className="ml-1 text-xs text-ink-muted capitalize">{x.kind}</span></span>
          <span className="flex"><Button size="sm" variant="ghost" onClick={() => { setErr(""); setEdit({ id: x.id, title: x.title, kind: x.kind, json: JSON.stringify(x.config, null, 2) }); }}>Edit<span className="sr-only"> {x.title}</span></Button><Button size="sm" variant="ghost" aria-label={`Delete ${x.title}`} onClick={() => setDel(x.id)}><Trash2 className="size-4 text-bad" /></Button></span></li>)}
        {lesson.exercises.length === 0 && <li className="text-ink-muted">None yet.</li>}
      </ul>
      <Button className="mt-3" size="sm" variant="secondary" onClick={() => { setErr(""); setEdit({ title: "", kind: "checklist", json: TEMPLATES.checklist }); }}><Plus className="size-4" aria-hidden />Add exercise</Button>
      <Modal wide open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit exercise" : "Add an exercise"}>
        {edit && (
          <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(""); save.mutate(edit); }}>
            {err && <Alert kind="error">{err}</Alert>}
            <TextField label="Title" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            <SelectField label="Type" value={edit.kind} disabled={!!edit.id} onChange={(e) => setEdit({ ...edit, kind: e.target.value, json: TEMPLATES[e.target.value] })}><option value="checklist">Checklist (self-assessed)</option><option value="sequence">Put steps in order</option><option value="excel">Excel Learning Lab</option></SelectField>
            <TextArea label="Configuration (JSON)" hint="Expected answers stay on the server and are never sent to learners. Excel checks: value, formula, function, bold, chart, filled." rows={14} className="font-mono" style={{ fontFamily: "ui-monospace, Consolas, monospace" }} value={edit.json} onChange={(e) => setEdit({ ...edit, json: e.target.value })} spellCheck={false} />
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit" loading={save.isPending}>Save exercise</Button></div>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} danger title="Delete exercise?" confirmLabel="Delete" loading={remove.isPending} message="Learner submissions for this exercise are deleted too. This cannot be undone." onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del)} />
    </Card>
  );
}
