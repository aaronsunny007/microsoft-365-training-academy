import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { QuizRunner } from "@/features/quiz/QuizRunner";
import { PageHeader } from "@/components/ui/layout";
import { api } from "@/lib/api";
import type { QuizView } from "@/lib/types";

export function QuizPage() {
  const { quizId = "" } = useParams();
  const { data } = useQuery({ queryKey: ["quiz", quizId], queryFn: () => api.get<QuizView>(`/quizzes/${quizId}`) });
  return (<><PageHeader title={data?.title ?? "Assessment"} crumbs={[{ label: "My learning", to: "/learning" }, { label: data?.title ?? "Assessment" }]} /><QuizRunner quizId={quizId} /></>);
}
