import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, ConfirmDialog, EmptyState, ErrorState, Modal, PageSkeleton, useToast } from "@/components/ui/feedback";
import { DataTable, PageHeader } from "@/components/ui/layout";
import { Badge, Button, CheckField, SelectField, TextField } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import type { Category } from "@/lib/types";

const schema = z.object({ name: z.string().trim().min(2, "Enter at least 2 characters.").max(80), description: z.string().max(300), app_key: z.enum(["excel", "word", "powerpoint", "teams", "general"]), sort_order: z.coerce.number().int(), is_active: z.boolean() });
type Form = z.input<typeof schema>;

export default function AdminCategories() {
  const qc = useQueryClient();
  const toast = useToast();
  const [edit, setEdit] = useState<Category | "new" | null>(null);
  const [del, setDel] = useState<Category | null>(null);
  const cats = useQuery({ queryKey: ["admin-categories"], queryFn: () => api.get<Category[]>("/admin/categories") });
  const after = (msg: string) => { toast.success(msg); setEdit(null); setDel(null); qc.invalidateQueries({ queryKey: ["admin-categories"] }); qc.invalidateQueries({ queryKey: ["categories"] }); };
  const remove = useMutation({ mutationFn: (id: string) => api.del(`/admin/categories/${id}`), onSuccess: () => after("Category deleted."), onError: (e) => { toast.error(errorMessage(e)); setDel(null); } });
  return (
    <>
      <PageHeader title="Categories" subtitle="Group courses by Microsoft 365 application." actions={<Button onClick={() => setEdit("new")}><Plus className="size-4" aria-hidden />Add category</Button>} />
      {cats.isLoading ? <PageSkeleton /> : cats.error ? <ErrorState error={cats.error} retry={cats.refetch} /> : cats.data?.length ? (
        <DataTable caption="Course categories" columns={["Name", "Application", "Courses", "Status", "Actions"]}>{cats.data.map((c) => (
          <tr key={c.id}><td className="px-4 py-3 font-medium">{c.name}<span className="block text-xs font-normal text-ink-muted">{c.description}</span></td><td className="px-4 py-3 capitalize">{c.app_key}</td><td className="px-4 py-3">{c.courses}</td><td className="px-4 py-3"><Badge tone={c.is_active ? "ok" : "neutral"}>{c.is_active ? "Active" : "Hidden"}</Badge></td>
            <td className="px-4 py-3"><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEdit(c)}><Pencil className="size-3.5" aria-hidden />Edit<span className="sr-only"> {c.name}</span></Button><Button size="sm" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => setDel(c)}><Trash2 className="size-4 text-bad" /></Button></div></td></tr>))}</DataTable>
      ) : <EmptyState title="No categories yet" action={<Button onClick={() => setEdit("new")}>Add a category</Button>}>Courses need a category before they can be published.</EmptyState>}
      {edit && <CategoryModal key={edit === "new" ? "new" : edit.id} cat={edit === "new" ? null : edit} onClose={() => setEdit(null)} onDone={() => after("Category saved.")} />}
      <ConfirmDialog open={!!del} danger title="Delete category?" confirmLabel="Delete" loading={remove.isPending} onCancel={() => setDel(null)} message={<>Delete <strong>{del?.name}</strong>? Categories that still contain courses cannot be deleted. Hide them instead.</>} onConfirm={() => del && remove.mutate(del.id)} />
    </>
  );
}

function CategoryModal({ cat, onClose, onDone }: { cat: Category | null; onClose: () => void; onDone: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { name: cat?.name ?? "", description: cat?.description ?? "", app_key: cat?.app_key ?? "general", sort_order: cat?.sort_order ?? 0, is_active: cat?.is_active ?? true } });
  const m = useMutation({ mutationFn: (v: Form) => (cat ? api.put(`/admin/categories/${cat.id}`, schema.parse(v)) : api.post("/admin/categories", schema.parse(v))), onSuccess: onDone });
  return (
    <Modal open onClose={onClose} title={cat ? "Edit category" : "Add category"}>
      <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => m.mutate(v))} aria-label="Category form">
        {m.error && <Alert kind="error">{errorMessage(m.error)}</Alert>}
        <TextField label="Name" error={errors.name?.message} {...register("name")} />
        <TextField label="Description" error={errors.description?.message} {...register("description")} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><SelectField label="Application" {...register("app_key")}><option value="general">General</option><option value="excel">Excel</option><option value="word">Word</option><option value="powerpoint">PowerPoint</option><option value="teams">Teams and OneDrive</option></SelectField><TextField label="Sort order" type="number" error={errors.sort_order?.message} {...register("sort_order")} /></div>
        <CheckField label="Visible to trainers and learners" {...register("is_active")} />
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={m.isPending}>Save category</Button></div>
      </form>
    </Modal>
  );
}
