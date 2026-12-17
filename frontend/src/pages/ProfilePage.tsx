import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useToast } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Badge, Button, Card, TextField } from "@/components/ui/primitives";
import { useAuth } from "@/hooks/useAuth";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";

export const profileSchema = z.object({ full_name: z.string().trim().min(2, "Enter your full name (at least 2 characters).").max(120), job_title: z.string().max(120), department: z.string().max(120) });
export const passwordSchema = z.object({
  current_password: z.string().min(1, "Enter your current password."),
  new_password: z.string().min(10, "Use at least 10 characters.").regex(/[A-Za-z]/, "Include at least one letter.").regex(/\d/, "Include at least one number."),
  confirm: z.string(),
}).refine((v) => v.new_password === v.confirm, { path: ["confirm"], message: "The new passwords do not match." });

export function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const p = useForm({ resolver: zodResolver(profileSchema), defaultValues: { full_name: user?.full_name ?? "", job_title: user?.job_title ?? "", department: user?.department ?? "" } });
  const pw = useForm({ resolver: zodResolver(passwordSchema) });
  const save = useMutation({ mutationFn: (v: z.infer<typeof profileSchema>) => api.patch<User>("/auth/me", v), onSuccess: (u) => { qc.setQueryData(["me"], u); toast.success("Profile updated."); }, onError: (e) => toast.error(errorMessage(e)) });
  const change = useMutation({ mutationFn: (v: z.infer<typeof passwordSchema>) => api.post("/auth/change-password", { current_password: v.current_password, new_password: v.new_password }), onSuccess: () => { pw.reset(); toast.success("Password changed."); }, onError: (e) => toast.error(errorMessage(e)) });
  if (!user) return null;
  return (
    <>
      <PageHeader title="Your profile" subtitle="Your name and role come from your account. We store only what the platform needs." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5"><h2 className="mb-1 text-lg">Account</h2><p className="mb-4 text-sm text-ink-soft">{user.email} · <Badge tone="brand" className="capitalize">{user.role}</Badge></p>
          <form onSubmit={p.handleSubmit((v) => save.mutate(v))} noValidate className="space-y-4" aria-label="Profile form">
            <TextField label="Full name" autoComplete="name" error={p.formState.errors.full_name?.message} {...p.register("full_name")} />
            <TextField label="Job title" error={p.formState.errors.job_title?.message} {...p.register("job_title")} />
            <TextField label="Department" error={p.formState.errors.department?.message} {...p.register("department")} />
            <Button type="submit" loading={save.isPending}>Save changes</Button></form></Card>
        <Card className="p-5"><h2 className="mb-4 text-lg">Change password</h2>
          <form onSubmit={pw.handleSubmit((v) => change.mutate(v))} noValidate className="space-y-4" aria-label="Change password form">
            <TextField label="Current password" type="password" autoComplete="current-password" error={pw.formState.errors.current_password?.message} {...pw.register("current_password")} />
            <TextField label="New password" type="password" autoComplete="new-password" hint="At least 10 characters with letters and numbers." error={pw.formState.errors.new_password?.message} {...pw.register("new_password")} />
            <TextField label="Confirm new password" type="password" autoComplete="new-password" error={pw.formState.errors.confirm?.message} {...pw.register("confirm")} />
            <Button type="submit" loading={change.isPending}>Change password</Button></form></Card>
      </div>
    </>
  );
}
