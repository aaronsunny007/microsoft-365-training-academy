import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, ErrorState, PageSkeleton, useToast } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Button, Card, CheckField, TextField } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";

const schema = z.object({ organisation_name: z.string().trim().min(2, "Enter at least 2 characters.").max(100), certificate_signatory: z.string().trim().min(2, "Enter at least 2 characters.").max(100), allow_self_enrolment: z.boolean() });
type Form = z.infer<typeof schema>;

export default function AdminSettings() {
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["admin-settings"], queryFn: () => api.get<Form>("/admin/settings") });
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} retry={refetch} />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: Form }) {
  const toast = useToast();
  const qc = useQueryClient();
  const { register, handleSubmit, formState: { errors, isDirty }, reset } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: initial });
  const m = useMutation({ mutationFn: (v: Form) => api.put<Form>("/admin/settings", v), onSuccess: (v) => { toast.success("Settings saved."); reset(v); qc.invalidateQueries({ queryKey: ["admin-settings"] }); }, onError: (e) => toast.error(errorMessage(e)) });
  return (
    <>
      <PageHeader title="Settings" subtitle="Organisation details used on certificates, and enrolment rules." />
      <Card className="max-w-2xl p-5">
        <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => m.mutate(v))} aria-label="Platform settings form">
          <TextField label="Organisation name" hint="Shown on certificates." error={errors.organisation_name?.message} {...register("organisation_name")} />
          <TextField label="Certificate signatory" hint="Name printed under the certificate." error={errors.certificate_signatory?.message} {...register("certificate_signatory")} />
          <CheckField label="Allow learners to enrol themselves" hint="When off, learners can only join courses they are assigned to." {...register("allow_self_enrolment")} />
          <Alert kind="info">Certificates are platform completion records. They are not Microsoft certifications or accreditation.</Alert>
          <Button type="submit" loading={m.isPending} disabled={!isDirty}>Save settings</Button>
        </form>
      </Card>
    </>
  );
}
