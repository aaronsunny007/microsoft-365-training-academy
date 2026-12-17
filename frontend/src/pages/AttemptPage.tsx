import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { ErrorState, PageSkeleton } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Button } from "@/components/ui/primitives";
import { ReviewView } from "@/features/quiz/QuizRunner";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { AttemptReview } from "@/lib/types";

export function AttemptPage() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["attempt", id], queryFn: () => api.get<AttemptReview>(`/attempts/${id}`) });
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} retry={refetch} />;
  return (<><PageHeader title={data.quiz_title} subtitle={`${data.learner ? data.learner.name + " · " : ""}Attempt ${data.attempt_no} · ${fmtDateTime(data.submitted_at)}`} actions={<Button variant="secondary" onClick={() => nav(-1)}>Back</Button>} /><ReviewView review={data} /></>);
}
