import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Pencil, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, EmptyState, ErrorState, Modal, PageSkeleton, useToast } from "@/components/ui/feedback";
import { DataTable, PageHeader, Pagination } from "@/components/ui/layout";
import { Badge, Button, CheckField, SelectField, TextField } from "@/components/ui/primitives";
import { api, ApiError, errorMessage } from "@/lib/api";
import { cap, fmtDate } from "@/lib/format";
import type { Paged, User } from "@/lib/types";

const passwordRule = z.string().min(10, "Use at least 10 characters.").regex(/[A-Za-z]/, "Include a letter.").regex(/\d/, "Include a number.");
const createSchema = z.object({ full_name: z.string().trim().min(2, "Enter a name."), email: z.string().trim().email("Enter a valid email address."), role: z.enum(["learner", "trainer", "admin"]), password: passwordRule, job_title: z.string().max(120), department: z.string().max(120) });
const editSchema = z.object({ full_name: z.string().trim().min(2, "Enter a name."), role: z.enum(["learner", "trainer", "admin"]), job_title: z.string().max(120), department: z.string().max(120), is_active: z.boolean() });
const resetSchema = z.object({ new_password: passwordRule });

export default function AdminUsers() {
  const qc = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<{ kind: "create" } | { kind: "edit"; user: User } | { kind: "reset"; user: User } | null>(null);
  const users = useQuery({ queryKey: ["admin-users", q, role, page], placeholderData: (p) => p, queryFn: () => api.get<Paged<User>>(`/admin/users?page=${page}&page_size=15${q ? `&q=${encodeURIComponent(q)}` : ""}${role ? `&role=${role}` : ""}`) });
  const done = (msg: string) => { toast.success(msg); setMode(null); qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); };
  return (
    <>
      <PageHeader title="Users" subtitle="Create accounts, change roles, deactivate access and reset passwords. Roles are enforced by the server." actions={<Button onClick={() => setMode({ kind: "create" })}><UserPlus className="size-4" aria-hidden />Add user</Button>} />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
        <TextField label="Search users" placeholder="Name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <SelectField label="Role" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">All roles</option><option value="learner">Learner</option><option value="trainer">Trainer</option><option value="admin">Admin</option></SelectField>
      </div>
      {users.isLoading ? <PageSkeleton /> : users.error ? <ErrorState error={users.error} retry={users.refetch} /> : users.data?.items.length ? (
        <>
          <DataTable caption="User accounts" columns={["Name", "Role", "Status", "Last sign-in", "Actions"]}>{users.data.items.map((u) => (
            <tr key={u.id}><td className="px-4 py-3 font-medium">{u.full_name}<span className="block text-xs font-normal text-ink-muted">{u.email}</span></td><td className="px-4 py-3"><Badge tone={u.role === "admin" ? "bad" : u.role === "trainer" ? "brand" : "neutral"}>{cap(u.role)}</Badge></td>
              <td className="px-4 py-3"><Badge tone={u.is_active ? "ok" : "warn"}>{u.is_active ? "Active" : "Deactivated"}</Badge></td><td className="px-4 py-3">{fmtDate(u.last_login_at)}</td>
              <td className="px-4 py-3"><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setMode({ kind: "edit", user: u })}><Pencil className="size-3.5" aria-hidden />Edit<span className="sr-only"> {u.full_name}</span></Button><Button size="sm" variant="ghost" onClick={() => setMode({ kind: "reset", user: u })}><KeyRound className="size-3.5" aria-hidden />Reset password<span className="sr-only"> for {u.full_name}</span></Button></div></td></tr>))}</DataTable>
          <Pagination page={page} pageSize={15} total={users.data.total} onPage={setPage} />
        </>
      ) : <EmptyState title="No users match your search">Try a different name, email or role.</EmptyState>}
      {mode?.kind === "create" && <CreateModal onClose={() => setMode(null)} onDone={() => done("User created.")} />}
      {mode?.kind === "edit" && <EditModal user={mode.user} onClose={() => setMode(null)} onDone={() => done("User updated.")} />}
      {mode?.kind === "reset" && <ResetModal user={mode.user} onClose={() => setMode(null)} onDone={() => done("Password reset. Share it with the user securely.")} />}
    </>
  );
}

const serverMsg = (e: unknown) => (e instanceof ApiError && e.details?.length ? e.details.map((d) => d.message).join(" ") : errorMessage(e));

function CreateModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof createSchema>>({ resolver: zodResolver(createSchema), defaultValues: { role: "learner", full_name: "", email: "", password: "", job_title: "", department: "" } });
  const m = useMutation({ mutationFn: (v: z.infer<typeof createSchema>) => api.post("/admin/users", v), onSuccess: onDone });
  return (
    <Modal open onClose={onClose} title="Add a user">
      <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => m.mutate(v))} aria-label="Add user form">
        {m.error && <Alert kind="error">{serverMsg(m.error)}</Alert>}
        <TextField label="Full name" error={errors.full_name?.message} {...register("full_name")} />
        <TextField label="Email" type="email" error={errors.email?.message} {...register("email")} />
        <SelectField label="Role" {...register("role")}><option value="learner">Learner</option><option value="trainer">Trainer</option><option value="admin">Admin</option></SelectField>
        <TextField label="Temporary password" type="password" autoComplete="new-password" hint="At least 10 characters with a letter and a number." error={errors.password?.message} {...register("password")} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField label="Job title" {...register("job_title")} /><TextField label="Department" {...register("department")} /></div>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={m.isPending}>Create user</Button></div>
      </form>
    </Modal>
  );
}

function EditModal({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof editSchema>>({ resolver: zodResolver(editSchema), defaultValues: { full_name: user.full_name, role: user.role, job_title: user.job_title, department: user.department, is_active: user.is_active } });
  const m = useMutation({ mutationFn: (v: z.infer<typeof editSchema>) => api.patch(`/admin/users/${user.id}`, v), onSuccess: onDone });
  return (
    <Modal open onClose={onClose} title={`Edit ${user.full_name}`}>
      <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => m.mutate(v))} aria-label="Edit user form">
        {m.error && <Alert kind="error">{serverMsg(m.error)}</Alert>}
        <TextField label="Full name" error={errors.full_name?.message} {...register("full_name")} />
        <SelectField label="Role" {...register("role")}><option value="learner">Learner</option><option value="trainer">Trainer</option><option value="admin">Admin</option></SelectField>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField label="Job title" {...register("job_title")} /><TextField label="Department" {...register("department")} /></div>
        <CheckField label="Account is active" hint="Deactivated users are signed out immediately and cannot sign in." {...register("is_active")} />
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={m.isPending}>Save changes</Button></div>
      </form>
    </Modal>
  );
}

function ResetModal({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });
  const m = useMutation({ mutationFn: (v: z.infer<typeof resetSchema>) => api.post(`/admin/users/${user.id}/reset-password`, v), onSuccess: onDone });
  return (
    <Modal open onClose={onClose} title={`Reset password for ${user.full_name}`}>
      <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => m.mutate(v))} aria-label="Reset password form">
        {m.error && <Alert kind="error">{serverMsg(m.error)}</Alert>}
        <TextField label="New password" type="password" autoComplete="new-password" hint="At least 10 characters with a letter and a number." error={errors.new_password?.message} {...register("new_password")} />
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={m.isPending}>Reset password</Button></div>
      </form>
    </Modal>
  );
}
