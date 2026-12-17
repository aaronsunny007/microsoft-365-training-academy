import { useQuery } from "@tanstack/react-query";
import { Award, Printer } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ErrorState, PageSkeleton } from "@/components/ui/feedback";
import { useTitle } from "@/components/ui/layout";
import { Button } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { fmtDate, fmtMinutes } from "@/lib/format";
import type { CertificateData } from "@/lib/types";

export function CertificatePage() {
  const { id = "" } = useParams();
  useTitle("Certificate of completion");
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["certificate", id], queryFn: () => api.get<CertificateData>(`/certificates/${id}`) });
  if (isLoading) return <div className="p-8"><PageSkeleton /></div>;
  if (error || !data) return <div className="mx-auto max-w-xl p-8"><ErrorState error={error} retry={refetch} /><Link to="/learning" className="mt-4 inline-block">Back to My learning</Link></div>;
  return (
    <div className="min-h-screen bg-surface p-4 sm:p-8">
      <div className="no-print mx-auto mb-4 flex max-w-4xl items-center justify-between"><Link to="/learning">← Back to My learning</Link><Button onClick={() => window.print()}><Printer className="size-4" aria-hidden />Print or save as PDF</Button></div>
      <main id="main" className="mx-auto max-w-4xl rounded-lg border-[10px] border-double border-navy-800 bg-white p-8 text-center shadow-card sm:p-14" aria-label="Certificate of completion">
        <Award className="mx-auto size-12 text-brand-600" aria-hidden />
        <p className="mt-3 text-sm font-semibold uppercase tracking-[0.25em] text-ink-muted">{data.organisation}</p>
        <h1 className="mt-4 text-3xl font-semibold text-navy-900 sm:text-4xl">Certificate of Completion</h1>
        <p className="mt-8 text-ink-soft">This certifies that</p>
        <p className="mt-2 border-b border-line pb-3 text-3xl font-semibold text-ink sm:text-4xl" data-testid="cert-name">{data.learner_name}</p>
        <p className="mt-6 text-ink-soft">has completed all the required lessons and passed the final assessment for</p>
        <p className="mt-2 text-2xl font-semibold text-brand-700" data-testid="cert-course">{data.course_title}</p>
        <p className="mt-1 text-sm text-ink-muted">Approximately {fmtMinutes(data.course_minutes)} of guided learning</p>
        <dl className="mt-10 grid gap-6 text-sm sm:grid-cols-3">
          <div><dt className="text-ink-muted">Date of completion</dt><dd className="mt-1 font-medium">{fmtDate(data.issued_at)}</dd></div>
          <div><dt className="text-ink-muted">Reference</dt><dd className="mt-1 font-mono font-medium" data-testid="cert-ref">{data.reference}</dd></div>
          <div><dt className="text-ink-muted">Issued by</dt><dd className="mt-1 font-medium">{data.signatory}</dd></div>
        </dl>
        <p className="mx-auto mt-10 max-w-xl text-xs leading-5 text-ink-muted">{data.disclaimer}</p>
      </main>
    </div>
  );
}
