import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, CheckCircle2, Circle, Clock, FileCheck2, Megaphone, PlayCircle, Target } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { CourseVisual } from "@/components/CourseVisual";
import { ErrorState, PageSkeleton, ProgressBar, useToast } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Badge, Button, Card, LinkButton } from "@/components/ui/primitives";
import { useAuth } from "@/hooks/useAuth";
import { api, errorMessage } from "@/lib/api";
import { cap, fmtDate, fmtMinutes } from "@/lib/format";
import type { CourseDetail, CourseProgress } from "@/lib/types";

export function CourseDetailPage() {
  const { slug = "" } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const { data: c, error, isLoading, refetch } = useQuery({ queryKey: ["course", slug], queryFn: () => api.get<CourseDetail>(`/courses/${slug}`) });
  const enrolled = Boolean(c?.enrolment);
  const prog = useQuery({ queryKey: ["course-progress", slug], enabled: enrolled, queryFn: () => api.get<CourseProgress>(`/courses/${slug}/progress`) });
  const enrol = useMutation({
    mutationFn: () => api.post(`/courses/${slug}/enrol`),
    onSuccess: () => { qc.invalidateQueries(); toast.success("You are enrolled. You can start the first lesson now."); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (isLoading) return <PageSkeleton />;
  if (error || !c) return <ErrorState error={error} retry={refetch} />;
  const all = c.modules.flatMap((m) => m.lessons);
  const nextId = prog.data?.progress.next_lesson_id ?? c.enrolment?.last_lesson_id ?? all[0]?.id;
  const e = c.enrolment;
  const manage = user?.role !== "learner";
  return (
    <>
      <PageHeader title={c.title} crumbs={[{ label: "Course catalogue", to: "/courses" }, { label: c.title }]} subtitle={c.summary} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card className="overflow-hidden"><CourseVisual app={c.category?.app_key} className="h-32" />
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-2"><Badge tone="brand">{c.category?.name ?? "Uncategorised"}</Badge><Badge>{cap(c.level)}</Badge>{c.status !== "published" && <Badge tone="warn">{cap(c.status)} · not visible to learners</Badge>}</div>
              <p className="whitespace-pre-line text-ink-soft">{c.description}</p>
              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-ink-muted">Duration</dt><dd className="font-medium"><Clock className="mr-1 inline size-4" aria-hidden />{fmtMinutes(c.estimated_minutes)}</dd></div>
                <div><dt className="text-ink-muted">Lessons</dt><dd className="font-medium">{c.lesson_count}</dd></div>
                <div><dt className="text-ink-muted">Trainer</dt><dd className="font-medium">{c.trainer.name}{c.trainer.job_title && <span className="block text-xs font-normal text-ink-muted">{c.trainer.job_title}</span>}</dd></div>
              </dl>
            </div></Card>
          <Card as="section" className="p-5" aria-labelledby="obj-h"><h2 id="obj-h" className="mb-3 flex items-center gap-2 text-lg"><Target className="size-5 text-brand-600" aria-hidden />What you will learn</h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{c.objectives.map((o) => <li key={o} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />{o}</li>)}</ul>
            {c.prerequisites && <p className="mt-4 text-sm text-ink-soft"><strong>Before you start:</strong> {c.prerequisites}</p>}</Card>
          <Card as="section" className="p-5" aria-labelledby="mod-h"><h2 id="mod-h" className="mb-3 text-lg">Course content</h2>
            <div className="space-y-5">{c.modules.map((m, mi) => (
              <div key={m.id}><h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Module {mi + 1}: {m.title}</h3>
                <ul className="mt-2 divide-y divide-line rounded-md border border-line">{m.lessons.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-3 py-2.5">
                    {l.completed ? <CheckCircle2 className="size-5 shrink-0 text-ok" aria-label="Completed" /> : <Circle className="size-5 shrink-0 text-slate-300" aria-label="Not completed" />}
                    <div className="min-w-0 flex-1">{e || manage ? <Link to={`/learn/${l.id}`} className="font-medium">{l.title}</Link> : <span className="font-medium">{l.title}</span>}<p className="truncate text-xs text-ink-muted">{l.summary}</p></div>
                    <span className="shrink-0 text-xs text-ink-muted">{fmtMinutes(l.estimated_minutes)}</span>
                  </li>))}</ul></div>))}</div></Card>
          {c.announcements.length > 0 && <Card className="p-5"><h2 className="mb-3 flex items-center gap-2 text-lg"><Megaphone className="size-5 text-brand-600" aria-hidden />Announcements</h2>{c.announcements.map((a) => <div key={a.id} className="mb-3 text-sm last:mb-0"><p className="font-medium">{a.title}</p><p className="text-ink-soft">{a.body}</p><p className="text-xs text-ink-muted">{a.author.name} · {fmtDate(a.created_at)}</p></div>)}</Card>}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start" aria-label="Enrolment">
          <Card className="p-5">
            {e ? (
              <>
                <p className="text-sm font-medium">{e.status === "completed" ? "You have completed this course" : "Your progress"}</p>
                <p className="mt-1 text-3xl font-semibold">{e.progress_percent}%</p>
                <ProgressBar className="mt-2" value={e.progress_percent} label={`${c.title} progress`} tone={e.status === "completed" ? "ok" : "brand"} />
                {prog.data && <p className="mt-2 text-xs text-ink-muted">{prog.data.progress.lessons_completed} of {prog.data.progress.lessons_required} lessons{prog.data.progress.assessments_required > 0 && ` · assessment ${prog.data.progress.assessments_passed ? "passed" : "not yet passed"}`}</p>}
                <div className="mt-4 flex flex-col gap-2">
                  {nextId && e.status !== "completed" && <LinkButton to={`/learn/${nextId}`}><PlayCircle className="size-4" aria-hidden />{e.progress_percent ? "Continue" : "Start the first lesson"}</LinkButton>}
                  {c.final_quiz && <LinkButton variant="secondary" to={`/quiz/${c.final_quiz.id}`}><FileCheck2 className="size-4" aria-hidden />Final assessment</LinkButton>}
                  {prog.data?.certificate && <LinkButton variant="secondary" to={`/certificates/${prog.data.certificate.id}`}><Award className="size-4" aria-hidden />View certificate</LinkButton>}
                </div>
              </>
            ) : manage ? (
              <><p className="text-sm text-ink-soft">You are viewing this course as {user?.role === "admin" ? "an administrator" : "a trainer"}. Preview mode does not record progress.</p><div className="mt-3 flex flex-col gap-2"><LinkButton to={`/learn/${all[0]?.id}`}>Preview first lesson</LinkButton>{(user?.role === "admin" || c.trainer.id === user?.id) && <LinkButton variant="secondary" to={`/trainer/courses/${c.id}`}>Open in editor</LinkButton>}</div></>
            ) : (
              <><p className="text-sm text-ink-soft">Enrolling is free and gives you access to every lesson, exercise and assessment.</p><Button className="mt-4 w-full" loading={enrol.isPending} onClick={() => enrol.mutate()}>Enrol in this course</Button></>
            )}
          </Card>
          <Card className="p-5"><h2 className="mb-2 text-base">How you complete this course</h2><ul className="space-y-2 text-sm text-ink-soft">{c.completion_rules.map((r) => <li key={r} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />{r}</li>)}</ul>
            <p className="mt-3 text-xs text-ink-muted">A completion certificate is a record from this platform only. It is not a Microsoft qualification.</p></Card>
        </aside>
      </div>
    </>
  );
}
