import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, FolderPlus, Pencil } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { EmptyState, ErrorState, Modal, PageSkeleton, useToast } from "@/components/ui/feedback";
import { DataTable, PageHeader } from "@/components/ui/layout";
import { Badge, Button, LinkButton, SelectField, TextField } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import { cap, fmtMinutes } from "@/lib/format";
import type { Category, EditorCourse } from "@/lib/types";

const schema = z.object({ title: z.string().trim().min(3, "Enter a title of at least 3 characters.").max(160), category_id: z.string().min(1, "Choose a category."), level: z.enum(["beginner", "intermediate", "advanced"]) });

export default function TrainerCourses() {
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const courses = useQuery({ queryKey: ["trainer-courses"], queryFn: () => api.get<EditorCourse[]>("/trainer/courses") });
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api.get<Category[]>("/categories") });
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { level: "beginner" as const, category_id: "", title: "" } });
  const create = useMutation({
    mutationFn: (v: z.infer<typeof schema>) => api.post<EditorCourse>("/trainer/courses", v),
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: ["trainer-courses"] }); toast.success("Draft course created. It is not visible to learners until you publish it."); nav(`/trainer/courses/${c.id}`); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (courses.isLoading) return <PageSkeleton />;
  if (courses.error) return <ErrorState error={courses.error} retry={courses.refetch} />;
  return (
    <>
      <PageHeader title="My courses" subtitle="Create courses, build lessons and assessments, then publish when ready." actions={<Button onClick={() => setOpen(true)}><FolderPlus className="size-4" aria-hidden />New course</Button>} />
      {courses.data?.length ? (
        <DataTable caption="Your courses" columns={["Course", "Status", "Level", "Lessons", "Learners", "Length", "Actions"]}>{courses.data.map((c) => (
          <tr key={c.id}><td className="px-4 py-3"><Link to={`/trainer/courses/${c.id}`} className="font-medium">{c.title}</Link><span className="block text-xs text-ink-muted">{c.category?.name ?? "No category"}</span></td>
            <td className="px-4 py-3"><Badge tone={c.status === "published" ? "ok" : c.status === "draft" ? "warn" : "neutral"}>{cap(c.status)}</Badge></td><td className="px-4 py-3">{cap(c.level)}</td><td className="px-4 py-3">{c.lesson_count}</td><td className="px-4 py-3">{c.enrolment_count}</td><td className="px-4 py-3">{fmtMinutes(c.estimated_minutes)}</td>
            <td className="px-4 py-3"><div className="flex gap-2"><LinkButton size="sm" variant="secondary" to={`/trainer/courses/${c.id}`}><Pencil className="size-3.5" aria-hidden />Edit<span className="sr-only"> {c.title}</span></LinkButton><LinkButton size="sm" variant="ghost" to={`/trainer/courses/${c.id}/report`}><BarChart3 className="size-3.5" aria-hidden />Report<span className="sr-only"> for {c.title}</span></LinkButton></div></td></tr>))}</DataTable>
      ) : <EmptyState title="You have not created a course yet" action={<Button onClick={() => setOpen(true)}>Create your first course</Button>}>Courses start as drafts. Learners only see them after you publish.</EmptyState>}
      <Modal open={open} onClose={() => setOpen(false)} title="Create a course">
        <form onSubmit={handleSubmit((v) => create.mutate(v))} noValidate className="space-y-4" aria-label="New course form">
          <TextField label="Course title" error={errors.title?.message} {...register("title")} />
          <SelectField label="Category" error={errors.category_id?.message} {...register("category_id")}><option value="">Choose a category</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
          <SelectField label="Level" {...register("level")}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></SelectField>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" loading={create.isPending}>Create draft</Button></div>
        </form>
      </Modal>
    </>
  );
}
