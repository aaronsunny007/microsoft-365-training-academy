import { useQuery } from "@tanstack/react-query";
import { Award, BookOpen, ClipboardList } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CourseCard } from "@/components/CourseCard";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/ui/feedback";
import { DataTable, PageHeader, TabPanel, Tabs } from "@/components/ui/layout";
import { Badge, LinkButton } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { CertificateStub, CourseCard as Course, ResultRow } from "@/lib/types";

export function LearningPage() {
  const [tab, setTab] = useState("courses");
  const courses = useQuery({ queryKey: ["enrolments"], queryFn: () => api.get<Course[]>("/me/enrolments") });
  const results = useQuery({ queryKey: ["results"], queryFn: () => api.get<ResultRow[]>("/me/results") });
  const certs = useQuery({ queryKey: ["certificates"], queryFn: () => api.get<CertificateStub[]>("/me/certificates") });
  if (courses.isLoading) return <PageSkeleton />;
  if (courses.error) return <ErrorState error={courses.error} retry={courses.refetch} />;
  return (
    <>
      <PageHeader title="My learning" subtitle="Your courses, assessment history and certificates in one place." />
      <Tabs label="My learning sections" value={tab} onChange={setTab} tabs={[{ id: "courses", label: "My courses", count: courses.data?.length }, { id: "results", label: "Assessment history", count: results.data?.length }, { id: "certs", label: "Certificates", count: certs.data?.length }]} />
      <TabPanel id="courses" value={tab}>{courses.data?.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.data.map((c) => <div key={c.id} className="relative"><CourseCard course={c} /></div>)}</div>
        : <EmptyState icon={<BookOpen className="size-6" />} title="You have not enrolled in a course yet" action={<LinkButton to="/courses">Browse the catalogue</LinkButton>}>Enrolled courses appear here with your progress.</EmptyState>}</TabPanel>
      <TabPanel id="results" value={tab}>{results.data?.length ? (
        <DataTable caption="Assessment attempts" columns={["Assessment", "Course", "Attempt", "Score", "Result", "Date", ""]}>{results.data.map((r) => (
          <tr key={r.id}><td className="px-4 py-2.5 font-medium">{r.quiz_title}</td><td className="px-4 py-2.5">{r.course_title}</td><td className="px-4 py-2.5">{r.attempt_no}</td><td className="px-4 py-2.5">{r.score}/{r.max_score} ({r.percent}%)</td>
            <td className="px-4 py-2.5"><Badge tone={r.passed ? "ok" : "warn"}>{r.passed ? "Passed" : "Not passed"}</Badge></td><td className="px-4 py-2.5">{fmtDateTime(r.submitted_at)}</td><td className="px-4 py-2.5"><Link to={`/attempts/${r.id}`}>Review<span className="sr-only"> {r.quiz_title} attempt {r.attempt_no}</span></Link></td></tr>))}</DataTable>
      ) : <EmptyState icon={<ClipboardList className="size-6" />} title="No assessments taken yet">Knowledge checks and final assessments you submit will be listed here with their feedback.</EmptyState>}</TabPanel>
      <TabPanel id="certs" value={tab}>{certs.data?.length ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">{certs.data.map((c) => (
          <li key={c.id} className="flex items-center gap-4 rounded-lg border border-line bg-white p-4 shadow-card"><Award className="size-9 shrink-0 text-brand-600" aria-hidden /><div className="min-w-0 flex-1"><p className="truncate font-medium">{c.course_title}</p><p className="text-xs text-ink-muted">Issued {fmtDate(c.issued_at)} · {c.reference}</p></div><LinkButton size="sm" variant="secondary" to={`/certificates/${c.id}`}>View</LinkButton></li>))}</ul>
      ) : <EmptyState icon={<Award className="size-6" />} title="No certificates yet">Complete every required lesson and pass the final assessment to earn a completion certificate.</EmptyState>}</TabPanel>
    </>
  );
}
