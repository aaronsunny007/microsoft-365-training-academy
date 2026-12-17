import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { EmptyState, ErrorState, PageSkeleton, ProgressBar, useToast } from "@/components/ui/feedback";
import { DataTable, PageHeader, StatCard, TabPanel, Tabs } from "@/components/ui/layout";
import { Badge, Button, SelectField, TextField } from "@/components/ui/primitives";
import { api, download, errorMessage } from "@/lib/api";
import { cap, fmtDate, fmtDateTime, relativeDays } from "@/lib/format";
import type { CourseReport } from "@/lib/types";

interface AttemptRow { id: string; learner_id: string; learner: string; quiz_title: string; is_final: boolean; attempt_no: number; score: number; max_score: number; percent: number; passed: boolean; submitted_at: string }

export default function CourseReportPage() {
  const { id = "" } = useParams();
  const toast = useToast();
  const [tab, setTab] = useState("learners");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const report = useQuery({ queryKey: ["report", id], queryFn: () => api.get<CourseReport>(`/trainer/courses/${id}/report`) });
  const attempts = useQuery({ queryKey: ["report-attempts", id], queryFn: () => api.get<AttemptRow[]>(`/trainer/courses/${id}/attempts`) });
  const rows = useMemo(() => (report.data?.learners ?? []).filter((l) => {
    if (search && !`${l.name} ${l.email}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (status === "support") return l.needs_support;
    return status === "all" || l.status === status;
  }), [report.data, search, status]);
  if (report.isLoading) return <PageSkeleton />;
  if (report.error || !report.data) return <ErrorState error={report.error} retry={report.refetch} />;
  const { summary, course } = report.data;
  return (
    <>
      <PageHeader title={`Results: ${course.title}`} crumbs={[{ label: "My courses", to: "/trainer/courses" }, { label: course.title, to: `/trainer/courses/${id}` }, { label: "Results" }]}
        actions={<Button variant="secondary" onClick={() => download(`/trainer/courses/${id}/report.csv`, "course-report.csv").catch((e) => toast.error(errorMessage(e)))}><Download className="size-4" aria-hidden />Export CSV</Button>} />
      <section aria-label="Summary" className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Enrolled" value={summary.enrolments} /><StatCard label="Completed" value={summary.completed} /><StatCard label="Average progress" value={`${summary.avg_progress}%`} /><StatCard label="Need support" value={summary.needs_support} hint="Failed final, score under 60%, or inactive 14+ days" />
      </section>
      <Tabs label="Report sections" value={tab} onChange={setTab} tabs={[{ id: "learners", label: "Learners", count: report.data.learners.length }, { id: "attempts", label: "Assessment attempts", count: attempts.data?.length }, { id: "questions", label: "Question difficulty" }]} />
      <TabPanel id="learners" value={tab}>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]"><TextField label="Search learners" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <SelectField label="Show" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All learners</option><option value="active">In progress</option><option value="completed">Completed</option><option value="support">Needs support</option></SelectField></div>
        {rows.length ? (
          <DataTable caption="Learner progress" columns={["Learner", "Status", "Progress", "Lessons", "Best score", "Attempts", "Last activity"]}>{rows.map((l) => (
            <tr key={l.user_id}><td className="px-4 py-3 font-medium">{l.name}<span className="block text-xs font-normal text-ink-muted">{l.email}</span></td>
              <td className="px-4 py-3"><Badge tone={l.status === "completed" ? "ok" : "brand"}>{cap(l.status)}</Badge>{l.needs_support && <Badge tone="warn" className="ml-1">Needs support</Badge>}{l.needs_support && <span className="block text-xs text-ink-muted">{l.support_reasons.join("; ")}</span>}</td>
              <td className="min-w-32 px-4 py-3"><ProgressBar value={l.progress_percent} label={`${l.name} progress`} /><span className="text-xs text-ink-muted">{l.progress_percent}%</span></td>
              <td className="px-4 py-3">{l.lessons_completed}/{l.lessons_required}</td><td className="px-4 py-3">{l.best_score === null ? "–" : `${l.best_score}%`}</td><td className="px-4 py-3">{l.attempts}</td><td className="px-4 py-3">{relativeDays(l.last_activity_at)}</td></tr>))}</DataTable>
        ) : <EmptyState title={report.data.learners.length ? "No learners match your filters" : "Nobody has enrolled yet"}>{report.data.learners.length ? "Try clearing the search or filter." : "Results appear here once learners enrol and start the course."}</EmptyState>}
      </TabPanel>
      <TabPanel id="attempts" value={tab}>
        {attempts.isLoading ? <PageSkeleton /> : attempts.error ? <ErrorState error={attempts.error} retry={attempts.refetch} /> : attempts.data?.length ? (
          <DataTable caption="Assessment attempts, newest first" columns={["Learner", "Assessment", "Attempt", "Score", "Result", "Submitted"]}>{attempts.data.map((a) => (
            <tr key={a.id}><td className="px-4 py-3 font-medium">{a.learner}</td><td className="px-4 py-3">{a.quiz_title}{a.is_final && <Badge tone="brand" className="ml-2">Final</Badge>}</td><td className="px-4 py-3">#{a.attempt_no}</td>
              <td className="px-4 py-3">{a.score}/{a.max_score} ({Math.round(a.percent)}%)</td><td className="px-4 py-3"><Badge tone={a.passed ? "ok" : "bad"}>{a.passed ? "Passed" : "Not passed"}</Badge></td><td className="px-4 py-3">{fmtDateTime(a.submitted_at)}</td></tr>))}</DataTable>
        ) : <EmptyState title="No attempts yet">Assessment attempts will be listed here, newest first.</EmptyState>}
      </TabPanel>
      <TabPanel id="questions" value={tab}>
        {report.data.question_difficulty.length ? (
          <>
            <p className="mb-3 text-sm text-ink-soft">Questions are sorted from hardest to easiest, based on the percentage of answers that were correct. Last updated {fmtDate(new Date().toISOString())}.</p>
            <DataTable caption="Question difficulty" columns={["Question", "Answered", "Correct", "% correct"]}>{report.data.question_difficulty.map((q) => (
              <tr key={q.question_id}><td className="px-4 py-3">{q.text}</td><td className="px-4 py-3">{q.answered}</td><td className="px-4 py-3">{q.correct}</td><td className="px-4 py-3"><Badge tone={q.percent_correct < 50 ? "bad" : q.percent_correct < 75 ? "warn" : "ok"}>{q.percent_correct}%</Badge></td></tr>))}</DataTable>
          </>
        ) : <EmptyState title="No question data yet">Once learners answer questions, the hardest ones appear here.</EmptyState>}
      </TabPanel>
    </>
  );
}
