import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Alert, ConfirmDialog, EmptyState, ErrorState, Modal, PageSkeleton, useToast } from "@/components/ui/feedback";
import { DataTable, PageHeader, TabPanel, Tabs } from "@/components/ui/layout";
import { Badge, Button, Card, LinkButton, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import { cap, fmtDate, plural } from "@/lib/format";
import type { Category, EditorCourse } from "@/lib/types";

const detailsSchema = z.object({
  title: z.string().trim().min(3, "Enter a title of at least 3 characters.").max(160),
  summary: z.string().trim().max(300, "Keep the summary under 300 characters."),
  description: z.string().max(5000),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  category_id: z.string(),
  estimated_minutes: z.coerce.number().int().min(5, "At least 5 minutes.").max(2400),
  objectives: z.string(),
  prerequisites: z.string().max(1000),
});
type DetailsForm = z.input<typeof detailsSchema>;

export default function CourseEditor() {
  const { id: courseId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "details";
  const qc = useQueryClient();
  const toast = useToast();
  const key = ["editor-course", courseId];
  const { data: course, error, isLoading, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<EditorCourse>(`/trainer/courses/${courseId}`) });
  const refresh = () => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ["trainer-courses"] }); };
  const status = useMutation({
    mutationFn: (a: "publish" | "unpublish" | "archive") => api.post<EditorCourse>(`/trainer/courses/${courseId}/${a}`),
    onSuccess: (_, a) => { refresh(); toast.success(a === "publish" ? "Course published. Learners can now enrol." : a === "unpublish" ? "Course moved back to draft." : "Course archived."); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const [archiving, setArchiving] = useState(false);
  if (isLoading) return <PageSkeleton />;
  if (error || !course) return <ErrorState error={error} retry={refetch} />;
  return (
    <>
      <PageHeader title={course.title} crumbs={[{ label: "My courses", to: "/trainer/courses" }, { label: "Edit course" }]}
        subtitle={<span className="inline-flex flex-wrap items-center gap-2"><Badge tone={course.status === "published" ? "ok" : course.status === "draft" ? "warn" : "neutral"}>{cap(course.status)}</Badge>{plural(course.lesson_count, "lesson")} · {plural(course.enrolment_count, "learner")}</span>}
        actions={<>
          <LinkButton variant="secondary" to={`/trainer/courses/${courseId}/report`}>Results</LinkButton>
          {course.status !== "published" ? <Button loading={status.isPending} onClick={() => status.mutate("publish")}>Publish course</Button> : <Button variant="secondary" loading={status.isPending} onClick={() => status.mutate("unpublish")}>Unpublish</Button>}
          {course.status !== "archived" && <Button variant="ghost" onClick={() => setArchiving(true)}>Archive</Button>}
        </>} />
      {status.error && <Alert kind="error" className="mb-4" title="Could not change the course status">{errorMessage(status.error)}</Alert>}
      <Tabs label="Course editor sections" value={tab} onChange={(t) => setParams({ tab: t })} tabs={[{ id: "details", label: "Details" }, { id: "content", label: "Content", count: course.lesson_count }, { id: "assessments", label: "Assessments", count: course.quizzes.length }, { id: "learners", label: "Learners" }]} />
      <TabPanel id="details" value={tab}><DetailsTab course={course} onSaved={refresh} /></TabPanel>
      <TabPanel id="content" value={tab}><ContentTab course={course} onChanged={refresh} /></TabPanel>
      <TabPanel id="assessments" value={tab}><AssessmentsTab course={course} onChanged={refresh} /></TabPanel>
      <TabPanel id="learners" value={tab}><LearnersTab course={course} /></TabPanel>
      <ConfirmDialog open={archiving} title="Archive this course?" danger confirmLabel="Archive course" loading={status.isPending} onCancel={() => setArchiving(false)}
        message="Archived courses disappear from the catalogue. Learners keep their progress and certificates. You can move it back to draft later." onConfirm={() => status.mutate("archive", { onSettled: () => setArchiving(false) })} />
    </>
  );
}

function DetailsTab({ course, onSaved }: { course: EditorCourse; onSaved: () => void }) {
  const toast = useToast();
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api.get<Category[]>("/categories") });
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<DetailsForm>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { title: course.title, summary: course.summary, description: course.description, level: course.level, category_id: course.category_id ?? "", estimated_minutes: course.estimated_minutes, objectives: course.objectives.join("\n"), prerequisites: course.prerequisites },
  });
  const save = useMutation({
    mutationFn: (v: DetailsForm) => {
      const p = detailsSchema.parse(v);
      return api.patch(`/trainer/courses/${course.id}`, { ...p, category_id: p.category_id || null, objectives: p.objectives.split("\n").map((s) => s.trim()).filter(Boolean) });
    },
    onSuccess: () => { toast.success("Course details saved."); onSaved(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Card className="max-w-3xl p-5">
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="space-y-4" aria-label="Course details form">
        <TextField label="Course title" error={errors.title?.message} {...register("title")} />
        <TextField label="Short summary" hint="Shown on course cards. Up to 300 characters." error={errors.summary?.message} {...register("summary")} />
        <TextArea label="Description" rows={5} error={errors.description?.message} {...register("description")} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SelectField label="Category" {...register("category_id")}><option value="">Choose a category</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
          <SelectField label="Level" {...register("level")}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></SelectField>
          <TextField label="Estimated minutes" type="number" error={errors.estimated_minutes?.message} {...register("estimated_minutes")} />
        </div>
        <TextArea label="Learning objectives" hint="One per line. At least one is needed to publish." rows={4} error={errors.objectives?.message} {...register("objectives")} />
        <TextArea label="Prerequisites" rows={2} error={errors.prerequisites?.message} {...register("prerequisites")} />
        <div className="flex items-center gap-3"><Button type="submit" loading={save.isPending} disabled={!isDirty}>Save details</Button>{!isDirty && <span className="text-sm text-ink-muted">No unsaved changes</span>}</div>
      </form>
    </Card>
  );
}

type NameForm = { title: string; description?: string };
function NameModal({ open, title, withDescription, initial, onClose, onSubmit, busy }: { open: boolean; title: string; withDescription?: boolean; initial?: NameForm; onClose: () => void; onSubmit: (v: NameForm) => void; busy: boolean }) {
  const schema = z.object({ title: z.string().trim().min(2, "Enter at least 2 characters.").max(160), description: z.string().max(400).optional() });
  const { register, handleSubmit, formState: { errors } } = useForm<NameForm>({ resolver: zodResolver(schema), defaultValues: initial ?? { title: "", description: "" } });
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <TextField label="Title" error={errors.title?.message} {...register("title")} />
        {withDescription && <TextArea label="Description (optional)" rows={2} error={errors.description?.message} {...register("description")} />}
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save</Button></div>
      </form>
    </Modal>
  );
}

function ContentTab({ course, onChanged }: { course: EditorCourse; onChanged: () => void }) {
  const toast = useToast();
  type Target = { kind: "module-new" } | { kind: "module-edit"; id: string; title: string; description: string } | { kind: "lesson-new"; moduleId: string };
  const [target, setTarget] = useState<Target | null>(null);
  const [del, setDel] = useState<{ kind: "modules" | "lessons"; id: string; title: string } | null>(null);
  const done = { onSuccess: () => { onChanged(); setTarget(null); setDel(null); }, onError: (e: unknown) => toast.error(errorMessage(e)) };
  const saveName = useMutation({
    mutationFn: (v: NameForm) => {
      if (!target) return Promise.resolve();
      if (target.kind === "module-new") return api.post(`/trainer/courses/${course.id}/modules`, { title: v.title, description: v.description ?? "" });
      if (target.kind === "module-edit") return api.patch(`/trainer/modules/${target.id}`, { title: v.title, description: v.description ?? "" });
      return api.post(`/trainer/modules/${target.moduleId}/lessons`, { title: v.title });
    }, ...done,
  });
  const move = useMutation({ mutationFn: (a: { kind: "modules" | "lessons"; id: string; direction: "up" | "down" }) => api.post(`/trainer/${a.kind}/${a.id}/move`, { direction: a.direction }), onSuccess: onChanged, onError: (e) => toast.error(errorMessage(e)) });
  const remove = useMutation({ mutationFn: (a: { kind: "modules" | "lessons"; id: string }) => api.del(`/trainer/${a.kind}/${a.id}`), ...done });
  const arrows = (kind: "modules" | "lessons", id: string, i: number, n: number, name: string) => (
    <>
      <Button size="sm" variant="ghost" disabled={i === 0 || move.isPending} aria-label={`Move ${name} up`} onClick={() => move.mutate({ kind, id, direction: "up" })}><ArrowUp className="size-4" /></Button>
      <Button size="sm" variant="ghost" disabled={i === n - 1 || move.isPending} aria-label={`Move ${name} down`} onClick={() => move.mutate({ kind, id, direction: "down" })}><ArrowDown className="size-4" /></Button>
    </>
  );
  const first = course.modules[0]?.lessons[0];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-soft">Organise the course into modules, and each module into lessons. Learners follow them in this order.</p>
        <div className="flex gap-2">
          {first && <LinkButton variant="secondary" to={`/learn/${first.id}`}><Eye className="size-4" aria-hidden />Preview as learner</LinkButton>}
          <Button onClick={() => setTarget({ kind: "module-new" })}><Plus className="size-4" aria-hidden />Add module</Button>
        </div>
      </div>
      {course.modules.length === 0 && <EmptyState title="No modules yet" action={<Button onClick={() => setTarget({ kind: "module-new" })}>Add the first module</Button>}>A course needs at least one module with a lesson before it can be published.</EmptyState>}
      {course.modules.map((m, mi) => (
        <Card key={m.id} as="section" aria-label={`Module ${m.title}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="min-w-0"><h3 className="text-base">{m.title}</h3>{m.description && <p className="text-sm text-ink-soft">{m.description}</p>}</div>
            <div className="flex items-center">
              {arrows("modules", m.id, mi, course.modules.length, `module ${m.title}`)}
              <Button size="sm" variant="ghost" aria-label={`Rename module ${m.title}`} onClick={() => setTarget({ kind: "module-edit", id: m.id, title: m.title, description: m.description })}><Pencil className="size-4" /></Button>
              <Button size="sm" variant="ghost" aria-label={`Delete module ${m.title}`} onClick={() => setDel({ kind: "modules", id: m.id, title: m.title })}><Trash2 className="size-4 text-bad" /></Button>
            </div>
          </div>
          <ul className="divide-y divide-line">
            {m.lessons.map((l, li) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <Link to={`/trainer/lessons/${l.id}`} className="font-medium">{l.title}</Link>
                  <p className="text-xs text-ink-muted">{l.estimated_minutes} min · {plural(l.blocks, "block")} · {plural(l.exercises, "exercise")} · {plural(l.resources, "resource")} · {plural(l.quizzes, "check")}{!l.required && " · Optional"}</p>
                </div>
                <div className="flex items-center">
                  {arrows("lessons", l.id, li, m.lessons.length, `lesson ${l.title}`)}
                  <LinkButton size="sm" variant="secondary" to={`/trainer/lessons/${l.id}`}>Edit<span className="sr-only"> {l.title}</span></LinkButton>
                  <Button size="sm" variant="ghost" aria-label={`Delete lesson ${l.title}`} onClick={() => setDel({ kind: "lessons", id: l.id, title: l.title })}><Trash2 className="size-4 text-bad" /></Button>
                </div>
              </li>
            ))}
            {m.lessons.length === 0 && <li className="px-4 py-3 text-sm text-ink-muted">No lessons in this module yet.</li>}
          </ul>
          <div className="border-t border-line px-4 py-2.5"><Button size="sm" variant="ghost" onClick={() => setTarget({ kind: "lesson-new", moduleId: m.id })}><Plus className="size-4" aria-hidden />Add lesson to {m.title}</Button></div>
        </Card>
      ))}
      {target && (
        <NameModal open key={target.kind + ("id" in target ? target.id : "")} onClose={() => setTarget(null)} busy={saveName.isPending} onSubmit={(v) => saveName.mutate(v)}
          title={target.kind === "module-new" ? "Add a module" : target.kind === "module-edit" ? "Edit module" : "Add a lesson"} withDescription={target.kind !== "lesson-new"}
          initial={target.kind === "module-edit" ? { title: target.title, description: target.description } : undefined} />
      )}
      <ConfirmDialog open={!!del} danger title={`Delete ${del?.kind === "modules" ? "module" : "lesson"}?`} confirmLabel="Delete" loading={remove.isPending} onCancel={() => setDel(null)}
        message={<>This permanently deletes <strong>{del?.title}</strong>{del?.kind === "modules" ? " and every lesson in it" : ""}, along with learner progress recorded against it. This cannot be undone.</>}
        onConfirm={() => del && remove.mutate({ kind: del.kind, id: del.id })} />
    </div>
  );
}

function AssessmentsTab({ course, onChanged }: { course: EditorCourse; onChanged: () => void }) {
  const toast = useToast();
  const [del, setDel] = useState<{ id: string; title: string } | null>(null);
  const remove = useMutation({ mutationFn: (id: string) => api.del(`/trainer/quizzes/${id}`), onSuccess: () => { onChanged(); setDel(null); toast.success("Assessment deleted."); }, onError: (e) => toast.error(errorMessage(e)) });
  const lessonTitle = (id: string | null) => course.modules.flatMap((m) => m.lessons).find((l) => l.id === id)?.title ?? "";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-2xl text-sm text-ink-soft">The final assessment decides course completion. Knowledge checks belong to a lesson and give learners practice. All marking happens on the server.</p>
        <LinkButton to={`/trainer/quizzes/new?course=${course.id}`}><Plus className="size-4" aria-hidden />New assessment</LinkButton>
      </div>
      {course.quizzes.length ? (
        <DataTable caption="Assessments in this course" columns={["Title", "Type", "Questions", "Pass mark", "Actions"]}>{course.quizzes.map((q) => (
          <tr key={q.id}><td className="px-4 py-3 font-medium">{q.title}</td><td className="px-4 py-3">{q.is_final ? <Badge tone="brand">Final assessment</Badge> : <span>Knowledge check{q.lesson_id && <span className="block text-xs text-ink-muted">{lessonTitle(q.lesson_id)}</span>}</span>}</td>
            <td className="px-4 py-3">{q.questions}</td><td className="px-4 py-3">{q.pass_percent}%</td>
            <td className="px-4 py-3"><div className="flex gap-2"><LinkButton size="sm" variant="secondary" to={`/trainer/quizzes/${q.id}`}>Edit<span className="sr-only"> {q.title}</span></LinkButton><Button size="sm" variant="ghost" aria-label={`Delete ${q.title}`} onClick={() => setDel(q)}><Trash2 className="size-4 text-bad" /></Button></div></td></tr>))}</DataTable>
      ) : <EmptyState title="No assessments yet">Add a final assessment so learners can complete the course and earn a completion certificate.</EmptyState>}
      <ConfirmDialog open={!!del} danger title="Delete assessment?" confirmLabel="Delete" loading={remove.isPending} onCancel={() => setDel(null)} message={<>This deletes <strong>{del?.title}</strong> and every learner attempt recorded against it. This cannot be undone.</>} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

const assignSchema = z.object({ due_date: z.string().optional(), note: z.string().max(500) });
const annSchema = z.object({ title: z.string().trim().min(2, "Enter a title.").max(160), body: z.string().trim().min(2, "Write a message.").max(3000) });

function LearnersTab({ course }: { course: EditorCourse }) {
  const toast = useToast();
  const qc = useQueryClient();
  const published = course.status === "published";
  const learners = useQuery({ queryKey: ["trainer-learners"], queryFn: () => api.get<{ id: string; name: string; email: string; department: string }[]>("/trainer/learners") });
  const assignments = useQuery({ queryKey: ["assignments", course.id], queryFn: () => api.get<{ id: string; learner: { id: string; name: string }; due_date: string | null; note: string }[]>(`/trainer/courses/${course.id}/assignments`) });
  const anns = useQuery({ queryKey: ["announcements", course.id], queryFn: () => api.get<{ id: string; title: string; body: string; created_at: string }[]>(`/trainer/courses/${course.id}/announcements`) });
  const [selected, setSelected] = useState<string[]>([]);
  const a = useForm<z.infer<typeof assignSchema>>({ resolver: zodResolver(assignSchema), defaultValues: { due_date: "", note: "" } });
  const n = useForm<z.infer<typeof annSchema>>({ resolver: zodResolver(annSchema), defaultValues: { title: "", body: "" } });
  const assign = useMutation({
    mutationFn: (v: z.infer<typeof assignSchema>) => api.post(`/trainer/courses/${course.id}/assignments`, { learner_ids: selected, due_date: v.due_date || null, note: v.note }),
    onSuccess: () => { toast.success("Training assigned. Learners were enrolled."); setSelected([]); a.reset(); qc.invalidateQueries({ queryKey: ["assignments", course.id] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const unassign = useMutation({ mutationFn: (id: string) => api.del(`/trainer/assignments/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["assignments", course.id] }), onError: (e) => toast.error(errorMessage(e)) });
  const post = useMutation({ mutationFn: (v: z.infer<typeof annSchema>) => api.post(`/trainer/courses/${course.id}/announcements`, v), onSuccess: () => { toast.success("Announcement posted."); n.reset(); qc.invalidateQueries({ queryKey: ["announcements", course.id] }); }, onError: (e) => toast.error(errorMessage(e)) });
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="text-base">Assign this course</h3>
        {!published && <Alert kind="warning" className="mt-3">Publish the course before assigning it to learners.</Alert>}
        <form className="mt-3 space-y-3" noValidate onSubmit={a.handleSubmit((v) => assign.mutate(v))} aria-label="Assign course form">
          <fieldset disabled={!published} className="space-y-3">
            <legend className="sr-only">Choose learners</legend>
            <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-line p-2">
              {learners.data?.map((l) => (
                <label key={l.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-stone/40"><input type="checkbox" className="size-4 accent-brand-600" checked={selected.includes(l.id)} onChange={() => toggle(l.id)} />{l.name}<span className="text-xs text-ink-muted">{l.department}</span></label>
              ))}
              {learners.data?.length === 0 && <p className="p-2 text-sm text-ink-muted">No active learners found.</p>}
            </div>
            <TextField label="Due date (optional)" type="date" {...a.register("due_date")} />
            <TextField label="Note to learners (optional)" {...a.register("note")} />
            <Button type="submit" loading={assign.isPending} disabled={!selected.length}>Assign to {plural(selected.length, "learner")}</Button>
          </fieldset>
        </form>
        <h4 className="mt-5 text-sm font-semibold">Current assignments</h4>
        <ul className="mt-2 divide-y divide-line text-sm">
          {assignments.data?.map((x) => <li key={x.id} className="flex items-center justify-between py-2"><span>{x.learner.name}<span className="block text-xs text-ink-muted">{x.due_date ? `Due ${fmtDate(x.due_date)}` : "No due date"}{x.note && ` · ${x.note}`}</span></span><Button size="sm" variant="ghost" onClick={() => unassign.mutate(x.id)}>Remove<span className="sr-only"> {x.learner.name}</span></Button></li>)}
          {assignments.data?.length === 0 && <li className="py-2 text-ink-muted">Nobody has been assigned yet.</li>}
        </ul>
      </Card>
      <Card className="p-5">
        <h3 className="text-base">Announcements</h3>
        <form className="mt-3 space-y-3" noValidate onSubmit={n.handleSubmit((v) => post.mutate(v))} aria-label="New announcement form">
          <TextField label="Title" error={n.formState.errors.title?.message} {...n.register("title")} />
          <TextArea label="Message" rows={3} error={n.formState.errors.body?.message} {...n.register("body")} />
          <Button type="submit" loading={post.isPending}>Post announcement</Button>
        </form>
        <ul className="mt-5 space-y-3">
          {anns.data?.map((x) => <li key={x.id} className="rounded-md border border-line p-3 text-sm"><p className="font-medium">{x.title}</p><p className="text-xs text-ink-muted">{fmtDate(x.created_at)}</p><p className="mt-1 whitespace-pre-line">{x.body}</p></li>)}
          {anns.data?.length === 0 && <li className="text-sm text-ink-muted">No announcements yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
