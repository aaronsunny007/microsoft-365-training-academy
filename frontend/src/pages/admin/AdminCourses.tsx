import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmDialog, EmptyState, ErrorState, PageSkeleton, useToast } from "@/components/ui/feedback";
import { DataTable, PageHeader } from "@/components/ui/layout";
import { Badge, Button, SelectField } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import { cap } from "@/lib/format";
import type { CourseCard } from "@/lib/types";

export default function AdminCourses() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [act, setAct] = useState<{ course: CourseCard; to: "draft" | "archived" } | null>(null);
  const courses = useQuery({ queryKey: ["admin-courses", status], queryFn: () => api.get<(CourseCard & { enrolment_count: number })[]>(`/admin/courses${status ? `?status=${status}` : ""}`) });
  const change = useMutation({
    mutationFn: (a: NonNullable<typeof act>) => api.post(`/admin/courses/${a.course.id}/status`, { status: a.to }),
    onSuccess: () => { toast.success("Course updated."); setAct(null); qc.invalidateQueries({ queryKey: ["admin-courses"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: (e) => { toast.error(errorMessage(e)); setAct(null); },
  });
  return (
    <>
      <PageHeader title="Courses" subtitle="Review every course. Administrators can unpublish or archive a course; trainers own publishing." />
      <div className="mb-4 max-w-xs"><SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All courses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></SelectField></div>
      {courses.isLoading ? <PageSkeleton /> : courses.error ? <ErrorState error={courses.error} retry={courses.refetch} /> : courses.data?.length ? (
        <DataTable caption="All courses" columns={["Course", "Trainer", "Status", "Learners", "Actions"]}>{courses.data.map((c) => (
          <tr key={c.id}><td className="px-4 py-3 font-medium">{c.title}<span className="block text-xs font-normal text-ink-muted">{c.category?.name ?? "No category"} · {c.lesson_count} lessons</span></td><td className="px-4 py-3">{c.trainer.name}</td>
            <td className="px-4 py-3"><Badge tone={c.status === "published" ? "ok" : c.status === "draft" ? "warn" : "neutral"}>{cap(c.status)}</Badge></td><td className="px-4 py-3">{c.enrolment_count}</td>
            <td className="px-4 py-3"><div className="flex gap-2">{c.status === "published" && <Button size="sm" variant="secondary" onClick={() => setAct({ course: c, to: "draft" })}>Unpublish<span className="sr-only"> {c.title}</span></Button>}{c.status !== "archived" && <Button size="sm" variant="ghost" onClick={() => setAct({ course: c, to: "archived" })}>Archive<span className="sr-only"> {c.title}</span></Button>}</div></td></tr>))}</DataTable>
      ) : <EmptyState title="No courses found">Nothing matches this filter.</EmptyState>}
      <ConfirmDialog open={!!act} danger={act?.to === "archived"} title={act?.to === "draft" ? "Unpublish course?" : "Archive course?"} confirmLabel={act?.to === "draft" ? "Unpublish" : "Archive"} loading={change.isPending} onCancel={() => setAct(null)}
        message={<>{act?.to === "draft" ? "New learners will no longer see" : "This removes from the catalogue"} <strong>{act?.course.title}</strong>. Existing progress and certificates are kept.</>} onConfirm={() => act && change.mutate(act)} />
    </>
  );
}
