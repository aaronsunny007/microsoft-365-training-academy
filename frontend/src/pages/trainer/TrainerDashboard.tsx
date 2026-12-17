import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BookCheck, GraduationCap, Percent, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/ui/feedback";
import { DataTable, PageHeader, StatCard } from "@/components/ui/layout";
import { Badge, Card, LinkButton } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { relativeDays } from "@/lib/format";
import type { Overview } from "@/lib/types";

const pct = (v: number | null) => (v === null ? "–" : `${v}%`);
const DIST_COLOURS = ["#94a3b8", "#4468e8", "#2543ad", "#146c3a"];

export default function TrainerDashboard() {
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["trainer-overview"], queryFn: () => api.get<Overview>("/trainer/overview") });
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} retry={refetch} />;
  const t = data.totals;
  return (
    <>
      <PageHeader title="Training dashboard" subtitle="Every figure is calculated from enrolments, lesson progress and assessment attempts stored in the platform." actions={<LinkButton to="/trainer/courses">Manage courses</LinkButton>} />
      <section aria-label="Key figures" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total learners" value={t.learners} icon={<Users className="size-5" />} hint="With at least one enrolment" />
        <StatCard label="Courses" value={t.courses} hint={`${t.published_courses} published`} icon={<BookCheck className="size-5" />} />
        <StatCard label="Active enrolments" value={t.active_enrolments} hint={`${t.completed_enrolments} completed`} icon={<GraduationCap className="size-5" />} />
        <StatCard label="Completion rate" value={pct(t.completion_rate)} hint={t.completion_rate === null ? "No enrolments yet" : data.definitions.completion_rate} icon={<Percent className="size-5" />} />
        <StatCard label="Assessment pass rate" value={pct(t.pass_rate)} hint={t.pass_rate === null ? "No attempts yet" : data.definitions.pass_rate} />
        <StatCard label="Average assessment score" value={pct(t.avg_score)} hint={t.avg_score === null ? "No attempts yet" : data.definitions.avg_score} />
        <StatCard label="Learners needing support" value={new Set(data.support.map((s) => s.user_id)).size} icon={<AlertTriangle className="size-5" />} hint="See the list below" />
      </section>
      {t.courses === 0 ? <div className="mt-6"><EmptyState title="No courses yet" action={<LinkButton to="/trainer/courses">Create a course</LinkButton>}>Create and publish a course to see learner analytics here.</EmptyState></div> : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-4"><h2 className="mb-1 text-base">Enrolments and completions by course</h2><p className="mb-3 text-xs text-ink-muted">Counts of learners</p>
              <div className="h-64" role="img" aria-label={"Bar chart. " + data.courses.map((c) => `${c.title}: ${c.enrolments} enrolled, ${c.completed} completed`).join("; ")}>
                <ResponsiveContainer width="100%" height="100%"><BarChart data={data.courses.map((c) => ({ ...c, short: c.title.replace("Microsoft ", "").slice(0, 18) }))}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="short" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend />
                  <Bar isAnimationActive={false} dataKey="enrolments" name="Enrolled" fill="#4468e8" radius={[3, 3, 0, 0]} /><Bar isAnimationActive={false} dataKey="completed" name="Completed" fill="#146c3a" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
            <Card className="p-4"><h2 className="mb-1 text-base">Learner progress</h2><p className="mb-3 text-xs text-ink-muted">Learners (per course enrolment) by progress band</p>
              <div className="h-64" role="img" aria-label={"Bar chart. " + data.progress_distribution.map((d) => `${d.label}: ${d.value}`).join("; ")}>
                <ResponsiveContainer width="100%" height="100%"><BarChart data={data.progress_distribution}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip />
                  <Bar isAnimationActive={false} dataKey="value" name="Enrolments" radius={[3, 3, 0, 0]}>{data.progress_distribution.map((_, i) => <Cell key={i} fill={DIST_COLOURS[i]} />)}</Bar></BarChart></ResponsiveContainer></div></Card>
          </div>
          <h2 className="mb-3 mt-8 text-lg">Course performance</h2>
          <DataTable caption="Performance of each course" columns={["Course", "Status", "Enrolled", "Completed", "Avg progress", "Avg score", "Pass rate", ""]}>{data.courses.map((c) => (
            <tr key={c.course_id}><td className="px-4 py-2.5 font-medium">{c.title}</td><td className="px-4 py-2.5"><Badge tone={c.status === "published" ? "ok" : "neutral"} className="capitalize">{c.status}</Badge></td><td className="px-4 py-2.5">{c.enrolments}</td><td className="px-4 py-2.5">{c.completed}</td>
              <td className="px-4 py-2.5">{c.avg_progress}%</td><td className="px-4 py-2.5">{pct(c.avg_score)}</td><td className="px-4 py-2.5">{pct(c.pass_rate)}</td><td className="px-4 py-2.5"><Link to={`/trainer/courses/${c.course_id}/report`}>View report<span className="sr-only"> for {c.title}</span></Link></td></tr>))}</DataTable>
          <h2 className="mb-1 mt-8 text-lg">Learners who may need support</h2><p className="mb-3 text-sm text-ink-soft">{data.definitions.support}</p>
          {data.support.length ? (
            <DataTable caption="Learners who may need support" columns={["Learner", "Course", "Progress", "Best score", "Last activity", "Why"]}>{data.support.map((s) => (
              <tr key={s.user_id + s.course_id}><td className="px-4 py-2.5 font-medium">{s.name}<span className="block text-xs font-normal text-ink-muted">{s.department}</span></td><td className="px-4 py-2.5">{s.course_title}</td><td className="px-4 py-2.5">{s.progress_percent}%</td>
                <td className="px-4 py-2.5">{pct(s.best_score)}</td><td className="px-4 py-2.5">{relativeDays(s.last_activity_at)}</td><td className="px-4 py-2.5"><ul className="list-disc pl-4 text-xs">{s.support_reasons.map((r) => <li key={r}>{r}</li>)}</ul></td></tr>))}</DataTable>
          ) : <EmptyState title="Nobody is flagged right now">Learners are flagged when they fail a final assessment, score very low or go quiet.</EmptyState>}
        </>
      )}
    </>
  );
}
