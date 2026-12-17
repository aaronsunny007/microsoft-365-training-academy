import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Circle, Clock, Download, ExternalLink, ListTree, Menu, PlayCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ErrorState, PageSkeleton, ProgressBar, useToast, Alert } from "@/components/ui/feedback";
import { useTitle } from "@/components/ui/layout";
import { Badge, Button, LinkButton } from "@/components/ui/primitives";
import { BlockRenderer } from "@/features/lesson/BlockRenderer";
import { ExerciseRunner } from "@/features/lesson/ExerciseRunner";
import { QuizRunner } from "@/features/quiz/QuizRunner";
import { useAuth } from "@/hooks/useAuth";
import { api, download, errorMessage } from "@/lib/api";
import { fmtBytes, fmtMinutes } from "@/lib/format";
import type { CourseDetail, Lesson } from "@/lib/types";

function Outline({ course, currentId, onNavigate }: { course: CourseDetail; currentId: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Course contents" className="space-y-4">
      {course.modules.map((m, i) => (
        <div key={m.id}><p className="eyebrow mb-1 px-2 !text-ink-muted">Module {i + 1}</p><p className="mb-1.5 px-2 font-display text-base leading-snug">{m.title}</p>
          <ul>{m.lessons.map((l) => (
            <li key={l.id}><Link to={`/learn/${l.id}`} onClick={onNavigate} aria-current={l.id === currentId ? "page" : undefined}
              className={clsx("flex items-start gap-2 rounded-lg px-2 py-2 text-sm no-underline transition-colors", l.id === currentId ? "bg-brand-100 font-medium text-ink" : "text-ink-soft hover:bg-stone")}>
              {l.completed ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sage-700" aria-label="Completed" /> : l.id === currentId ? <PlayCircle className="mt-0.5 size-4 shrink-0 text-terracotta-600" aria-hidden /> : <Circle className="mt-0.5 size-4 shrink-0 text-line-strong" aria-label="Not completed" />}
              <span>{l.title}</span></Link></li>))}</ul></div>))}
      {course.final_quiz && course.enrolment && <Link to={`/quiz/${course.final_quiz.id}`} className="block rounded-lg border border-line-strong px-3 py-2.5 text-sm font-medium text-ink no-underline hover:bg-stone/50">Final assessment <span className="block text-xs font-normal text-ink-muted">Pass mark {course.final_quiz.pass_percent}%</span></Link>}
    </nav>
  );
}

export function LessonPage() {
  const { lessonId = "" } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [menu, setMenu] = useState(false);
  const lesson = useQuery({ queryKey: ["lesson", lessonId], queryFn: () => api.get<Lesson>(`/lessons/${lessonId}`) });
  const slug = lesson.data?.course.slug;
  const course = useQuery({ queryKey: ["course", slug], enabled: Boolean(slug), queryFn: () => api.get<CourseDetail>(`/courses/${slug}`) });
  const l = lesson.data;
  useTitle(l?.title ?? "Lesson");

  // Save "where I am" so the learner can resume later.
  useEffect(() => { if (l && !l.preview) api.post(`/lessons/${lessonId}/visit`).then(() => qc.invalidateQueries({ queryKey: ["dashboard"] })).catch(() => {}); }, [lessonId, l?.preview]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.getElementById("lesson-top")?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, [lessonId]);

  const complete = useMutation({
    mutationFn: () => api.post<{ course_completed: boolean; certificate_id: string | null; progress: { percent: number } }>(`/lessons/${lessonId}/complete`),
    onSuccess: (r) => { qc.invalidateQueries(); toast.success(r.course_completed ? "Course complete! Your certificate has been issued." : "Lesson marked complete. Progress saved."); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (lesson.isLoading) return <div className="p-8"><PageSkeleton /></div>;
  if (lesson.error || !l) return <div className="mx-auto max-w-xl p-8"><ErrorState error={lesson.error} retry={lesson.refetch} /><Link to="/courses" className="mt-4 inline-block">Back to the catalogue</Link></div>;
  const done = l.status === "completed";
  const pendingEx = l.exercises.filter((e) => !e.passed);
  const back = user?.role === "learner" ? "/learning" : `/courses/${l.course.slug}`;
  const percent = course.data?.enrolment?.progress_percent ?? 0;
  return (
    <div className="min-h-screen bg-surface">
      <a href="#lesson-main" className="skip-link">Skip to lesson content</a>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-ivory/95 px-3 backdrop-blur sm:px-5">
        <button className="rounded-full p-2.5 hover:bg-stone lg:hidden" aria-label="Open course contents" aria-expanded={menu} onClick={() => setMenu(true)}><Menu className="size-5" /></button>
        <Link to={back} className="inline-flex items-center gap-1 text-sm text-ink-soft no-underline hover:text-ink"><ArrowLeft className="size-4" aria-hidden /><span className="hidden sm:inline">Exit lesson</span></Link>
        <div className="min-w-0 flex-1 text-center"><p className="truncate font-display text-base">{l.course.title}</p><p className="truncate text-xs text-ink-muted">Lesson {l.position} of {l.total_lessons}</p></div>
        {!l.preview && <div className="hidden w-40 sm:block"><ProgressBar value={percent} label="Course progress" /><p className="text-right text-xs text-ink-muted">{percent}%</p></div>}
        {l.preview && <Badge tone="warn">Preview</Badge>}
      </header>
      {menu && (<div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Course contents"><button className="absolute inset-0 bg-navy-950/50" aria-label="Close" onClick={() => setMenu(false)} />
        <div className="rise relative h-full w-80 max-w-[88vw] overflow-y-auto bg-ivory p-4"><button className="mb-2 ml-auto block p-1" aria-label="Close course contents" onClick={() => setMenu(false)}><X className="size-5" /></button>{course.data && <Outline course={course.data} currentId={lessonId} onNavigate={() => setMenu(false)} />}</div></div>)}
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 px-3 py-6 sm:px-5 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_280px]">
        <aside className="hidden lg:block"><div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-line bg-ivory p-3"><h2 className="mb-3 flex items-center gap-2 px-2 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted"><ListTree className="size-4 text-terracotta-600" aria-hidden />Course contents</h2>{course.data && <Outline course={course.data} currentId={lessonId} />}</div></aside>
        <main id="lesson-main" className="min-w-0">
          <article className="rounded-2xl border border-line bg-ivory p-5 shadow-card sm:p-10 lg:p-12">
            <p className="eyebrow">{l.module.title}</p>
            <h1 id="lesson-top" tabIndex={-1} className="display-lg mt-2 text-balance outline-none">{l.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink-muted"><span className="inline-flex items-center gap-1"><Clock className="size-4" aria-hidden />About {fmtMinutes(l.estimated_minutes)}</span>{done && <Badge tone="ok"><CheckCircle2 className="size-3.5" aria-hidden />Completed</Badge>}{!l.required && <Badge>Optional</Badge>}</p>
            <p className="lede mt-5 max-w-[60ch] font-display italic">{l.summary}</p>
            <div className="mt-6"><BlockRenderer blocks={l.content} /></div>
            {l.exercises.map((e) => <div key={e.id} className="mt-8"><ExerciseRunner exercise={e} lessonId={lessonId} /></div>)}
            {l.quizzes.map((q) => <section key={q.id} className="mt-8" aria-labelledby={`q-${q.id}`}><h2 id={`q-${q.id}`} className="mb-3 text-2xl">{q.title}</h2><QuizRunner quizId={q.id} /></section>)}
            <hr className="my-8 border-line" />
            <section aria-label="Lesson completion" className="rounded-xl bg-surface p-5">
              {l.preview ? <Alert kind="info">You are previewing this lesson. Completion is not recorded in preview mode.</Alert> : done ? (
                <p className="flex items-center gap-2 font-medium text-sage-700"><CheckCircle2 className="size-5" aria-hidden />You have completed this lesson. Your progress is saved.</p>
              ) : (
                <div className="flex flex-wrap items-center gap-3"><Button loading={complete.isPending} onClick={() => complete.mutate()}><CheckCircle2 className="size-4" aria-hidden />Mark lesson as complete</Button>
                  {pendingEx.length > 0 && <span className="text-sm text-warn">Pass the practical exercise above to unlock completion.</span>}</div>
              )}
              {complete.data?.course_completed && complete.data.certificate_id && <LinkButton className="mt-3" to={`/certificates/${complete.data.certificate_id}`}><Award className="size-4" aria-hidden />View your certificate</LinkButton>}
            </section>
            <nav aria-label="Lesson navigation" className="mt-6 flex items-center justify-between gap-3">
              {l.prev_id ? <LinkButton variant="secondary" to={`/learn/${l.prev_id}`}><ArrowLeft className="size-4" aria-hidden />Previous lesson</LinkButton> : <span />}
              {l.next_id ? <LinkButton to={`/learn/${l.next_id}`}>Next lesson<ArrowRight className="size-4" aria-hidden /></LinkButton> : course.data?.final_quiz && !l.preview ? <LinkButton to={`/quiz/${course.data.final_quiz.id}`}>Go to final assessment<ArrowRight className="size-4" aria-hidden /></LinkButton> : <LinkButton variant="secondary" to={back}>Back to course</LinkButton>}
            </nav>
          </article>
        </main>
        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start" aria-label="Lesson details">
          {l.objectives.length > 0 && <div className="rounded-xl border border-line bg-ivory p-4"><h2 className="eyebrow eyebrow-blue mb-3">Lesson objectives</h2><ul className="space-y-1.5 text-sm text-ink-soft">{l.objectives.map((o) => <li key={o} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sage-700" aria-hidden />{o}</li>)}</ul></div>}
          <div className="rounded-xl border border-line bg-ivory p-4"><h2 className="eyebrow eyebrow-blue mb-3">Resources</h2>
            {l.resources.length ? <ul className="space-y-2">{l.resources.map((r) => (<li key={r.id} className="text-sm">
              {r.kind === "file" ? <button className="flex items-start gap-2 text-left font-medium text-brand-700 hover:underline" onClick={() => download(`/resources/${r.id}/download`, r.name).catch((e) => toast.error(errorMessage(e)))}><Download className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{r.name}<span className="block text-xs font-normal text-ink-muted">{fmtBytes(r.size_bytes)}</span></span></button>
                : <a href={r.url ?? "#"} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 font-medium"><ExternalLink className="mt-0.5 size-4 shrink-0" aria-hidden />{r.name}<span className="sr-only"> (opens in a new tab)</span></a>}
              {r.description && <p className="ml-6 text-xs text-ink-muted">{r.description}</p>}</li>))}</ul> : <p className="text-sm text-ink-muted">No downloads for this lesson.</p>}</div>
          <div className="rounded-xl border border-line bg-ivory p-4 text-sm"><h2 className="eyebrow eyebrow-blue mb-3">Your status</h2>
            <p className="flex items-center gap-2">{done ? <><CheckCircle2 className="size-4 text-ok" aria-hidden />Completed</> : l.status === "in_progress" ? "In progress" : "Not started"}</p>
            {l.exercises.length > 0 && <p className="mt-1 text-xs text-ink-muted">Practical exercise: {pendingEx.length ? "not yet passed" : "passed"}</p>}</div>
        </aside>
      </div>
    </div>
  );
}
