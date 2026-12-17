import { useQuery } from "@tanstack/react-query";
import { Award, BookOpenCheck, CalendarClock, CheckCircle2, ClipboardCheck, GraduationCap, PlayCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { CourseCard } from "@/components/CourseCard";
import { CourseVisual } from "@/components/CourseVisual";
import { EmptyState, ErrorState, PageSkeleton, ProgressBar } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Badge, Card, LinkButton } from "@/components/ui/primitives";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { fmtDate, relativeDays } from "@/lib/format";
import type { Dashboard } from "@/lib/types";

export function DashboardPage() {
  const { user } = useAuth();
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("/me/dashboard") });
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} retry={refetch} />;
  const { stats, courses } = data;
  const cont = data.continue;
  const done = courses.filter((c) => c.enrolment?.status === "completed");
  const open = courses.filter((c) => c.enrolment?.status !== "completed");
  return (
    <>
      <PageHeader title={`Welcome back, ${user?.full_name.split(" ")[0]}`} subtitle={stats.enrolled ? "Here is where your learning stands today." : "You have not started a course yet. Browse the catalogue to begin."} />
      {cont ? (
        <section aria-label="Continue learning" className="rise mb-10 grid overflow-hidden rounded-3xl border border-line bg-ivory shadow-lift md:grid-cols-[0.8fr_1.2fr]">
          <CourseVisual app={cont.course.category?.app_key} className="min-h-44" />
          <div className="flex min-w-0 flex-col justify-center p-6 sm:p-8">
            <p className="eyebrow">Continue learning</p>
            <h2 className="mt-1.5 text-3xl leading-tight">{cont.course.title}</h2>
            <p className="mt-1 text-ink-soft">{cont.lesson ? `Next: ${cont.lesson.title}` : "Finish the final assessment to complete the course."}</p>
            <div className="mt-5 max-w-sm"><ProgressBar value={cont.course.enrolment?.progress_percent ?? 0} label="Course progress" /><p className="meta mt-1.5">{cont.course.enrolment?.progress_percent}% complete</p></div>
            <div className="mt-6">{cont.lesson ? <LinkButton to={`/learn/${cont.lesson.id}`}><PlayCircle className="size-4" aria-hidden />Resume lesson</LinkButton> : <LinkButton to={`/courses/${cont.course.slug}`}>Open course</LinkButton>}</div>
          </div>
        </section>
      ) : (
        <EmptyState icon={<GraduationCap className="size-6" />} title="Start your first course" action={<LinkButton to="/courses">Browse courses</LinkButton>}>Choose a course from the catalogue and enrol. Your progress will appear here.</EmptyState>
      )}
      <section aria-label="Your learning at a glance" className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        {[
          [BookOpenCheck, "Courses in progress", stats.in_progress, ""], [Award, "Courses completed", stats.completed, ""], [CheckCircle2, "Lessons completed", stats.lessons_completed, ""],
          [ClipboardCheck, "Average quiz score", stats.avg_quiz_percent === null ? "–" : `${stats.avg_quiz_percent}%`, stats.attempts ? `${stats.quizzes_passed} of ${stats.attempts} attempts passed` : "No attempts yet"],
        ].map(([Icon, label, value, hint]) => { const I = Icon as typeof Award; return (
          <div key={label as string} className="bg-ivory p-5"><p className="flex items-center gap-2 text-sm text-ink-soft"><I className="size-4 text-terracotta-600" aria-hidden />{label as string}</p><p className="mt-1 font-display text-4xl font-medium">{value as string | number}</p>{hint && <p className="meta mt-0.5">{hint as string}</p>}</div>); })}
      </section>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="enrolled-h">
          <h2 id="enrolled-h" className="mb-4 text-2xl">Your courses</h2>
          {open.length ? <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">{open.map((c) => <div key={c.id} className="relative"><CourseCard course={c} /></div>)}</div> : <p className="text-sm text-ink-soft">No courses in progress.</p>}
          {done.length > 0 && (<><h2 className="mb-4 mt-10 text-2xl">Completed</h2><div className="grid grid-cols-1 gap-6 sm:grid-cols-2">{done.map((c) => <div key={c.id} className="relative"><CourseCard course={c} /></div>)}</div></>)}
        </section>
        <div className="space-y-6">
          <Card className="p-5"><h2 className="mb-3 flex items-center gap-2 text-xl"><CalendarClock className="size-4 text-terracotta-600" aria-hidden />Training assignments</h2>
            {data.assignments.length ? <ul className="space-y-3">{data.assignments.map((a) => (
              <li key={a.id} className="text-sm"><p className="font-medium">{a.course_title}</p><p className="text-xs text-ink-muted">{a.due_date ? `Due ${fmtDate(a.due_date)}` : "No due date"}{a.done && " · Completed"}</p>{a.note && <p className="mt-0.5 text-xs text-ink-soft">{a.note}</p>}</li>))}</ul>
              : <p className="text-sm text-ink-soft">No assignments right now.</p>}</Card>
          <Card className="p-5"><h2 className="mb-3 text-xl">Recently viewed lessons</h2>
            {data.recent_lessons.length ? <ul className="space-y-2">{data.recent_lessons.map((l) => (
              <li key={l.lesson_id} className="text-sm"><Link to={`/learn/${l.lesson_id}`} className="font-medium">{l.title}</Link><p className="text-xs text-ink-muted">{l.course_title} · {relativeDays(l.last_viewed_at)}{l.status === "completed" && " · done"}</p></li>))}</ul>
              : <p className="text-sm text-ink-soft">Lessons you open will appear here.</p>}</Card>
          <Card className="p-5"><h2 className="mb-3 text-xl">Recent assessment results</h2>
            {data.recent_attempts.length ? <ul className="space-y-2">{data.recent_attempts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 text-sm"><Link to={`/attempts/${a.id}`} className="truncate">{a.quiz_title}</Link><Badge tone={a.passed ? "ok" : "warn"}>{a.percent}% · {a.passed ? "Passed" : "Not passed"}</Badge></li>))}</ul>
              : <p className="text-sm text-ink-soft">No assessments taken yet.</p>}</Card>
        </div>
      </div>
      {data.recommended.length > 0 && (<section className="mt-12 border-t border-line pt-10" aria-labelledby="rec-h"><h2 id="rec-h" className="mb-4 text-2xl">Recommended for you</h2><div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.recommended.map((c) => <div key={c.id} className="relative"><CourseCard course={c} /></div>)}</div></section>)}
    </>
  );
}
