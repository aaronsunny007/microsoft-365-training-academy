import { useQuery } from "@tanstack/react-query";
import { Award, BookOpen, GraduationCap, Users } from "lucide-react";
import { ErrorState, PageSkeleton } from "@/components/ui/feedback";
import { PageHeader, StatCard } from "@/components/ui/layout";
import { Card, LinkButton } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { cap } from "@/lib/format";
import type { AdminStats } from "@/lib/types";

export default function AdminOverview() {
  const { data: s, error, isLoading, refetch } = useQuery({ queryKey: ["admin-stats"], queryFn: () => api.get<AdminStats>("/admin/stats") });
  if (isLoading) return <PageSkeleton />;
  if (error || !s) return <ErrorState error={error} retry={refetch} />;
  const list = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => <li key={k} className="flex justify-between py-1.5"><span>{cap(k)}</span><span className="font-medium">{v}</span></li>);
  return (
    <>
      <PageHeader title="Administration" subtitle="Platform-wide figures, users, courses and settings." />
      <section aria-label="Key figures" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active users" value={s.active_users} hint={`${s.inactive_users} deactivated`} icon={<Users className="size-5" />} />
        <StatCard label="Enrolments" value={s.enrolments} hint={`${s.completions} completed`} icon={<GraduationCap className="size-5" />} />
        <StatCard label="Certificates issued" value={s.certificates} icon={<Award className="size-5" />} />
        <StatCard label="Assessment pass rate" value={s.quiz_pass_rate === null ? "–" : `${s.quiz_pass_rate}%`} hint={`${s.quiz_attempts} attempts`} icon={<BookOpen className="size-5" />} />
      </section>
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-5"><h2 className="text-base">Users by role</h2><ul className="mt-2 divide-y divide-line text-sm">{list(s.users_by_role)}</ul><LinkButton className="mt-3" size="sm" variant="secondary" to="/admin/users">Manage users</LinkButton></Card>
        <Card className="p-5"><h2 className="text-base">Courses by status</h2><ul className="mt-2 divide-y divide-line text-sm">{list(s.courses_by_status)}</ul><LinkButton className="mt-3" size="sm" variant="secondary" to="/admin/courses">Manage courses</LinkButton></Card>
      </div>
    </>
  );
}
