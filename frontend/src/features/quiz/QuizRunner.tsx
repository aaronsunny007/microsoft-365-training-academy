import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { Award, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog, ErrorState, PageSkeleton, ProgressBar, useToast, Alert } from "@/components/ui/feedback";
import { Badge, Button, LinkButton } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { AttemptReview, AttemptSummary, QuizView } from "@/lib/types";

const TYPE_LABEL = { single: "Choose one answer", multiple: "Choose all correct answers", truefalse: "True or false", scenario: "Scenario: choose one answer" };

export function ReviewView({ review, showHeader = true }: { review: AttemptReview; showHeader?: boolean }) {
  return (
    <div>
      {showHeader && (
        <div className={clsx("rounded-xl border p-5", review.passed ? "border-sage bg-sage-100" : "border-mustard bg-mustard-100")} role="status">
          <p className="flex items-center gap-2 text-lg font-semibold">{review.passed ? <CheckCircle2 className="size-6 text-ok" aria-hidden /> : <XCircle className="size-6 text-warn" aria-hidden />}{review.passed ? "You passed" : "Not passed yet"}</p>
          <p className="mt-1 font-display text-5xl font-medium" data-testid="score">{review.percent}%</p>
          <p className="text-sm">You scored {review.score} out of {review.max_score} points. The pass mark is {review.pass_percent}%. Attempt {review.attempt_no}.</p>
        </div>
      )}
      <ol className="mt-5 space-y-4">
        {review.questions.map((q, n) => (
          <li key={q.id} className="rounded-xl border border-line bg-ivory p-4">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold"><span>Question {n + 1}</span>{q.is_correct ? <Badge tone="ok">Correct · {q.awarded_points} {q.awarded_points === 1 ? "point" : "points"}</Badge> : <Badge tone="bad">Incorrect</Badge>}</p>
            {q.scenario && <p className="mt-2 rounded-lg bg-stone/50 p-3 font-display text-base italic">{q.scenario}</p>}
            <p className="mt-2 font-medium">{q.text}</p>
            <ul className="mt-2 space-y-1.5">
              {q.options.map((o) => { const chosen = q.selected_option_ids.includes(o.id); return (
                <li key={o.id} className={clsx("flex items-start gap-2 rounded-md border px-3 py-2 text-sm", o.is_correct ? "border-ok/40 bg-ok-bg" : chosen ? "border-bad/40 bg-bad-bg" : "border-line")}>
                  {o.is_correct ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden /> : chosen ? <XCircle className="mt-0.5 size-4 shrink-0 text-bad" aria-hidden /> : <span className="size-4 shrink-0" aria-hidden />}
                  <span>{o.text}<span className="sr-only">{o.is_correct ? " (correct answer)" : ""}{chosen ? " (your answer)" : ""}</span>{chosen && <span className="ml-2 text-xs text-ink-muted">Your answer</span>}{o.is_correct && !chosen && <span className="ml-2 text-xs text-ok">Correct answer</span>}</span></li>); })}
            </ul>
            {q.explanation && <p className="mt-2 text-sm text-ink-soft"><strong>Why:</strong> {q.explanation}</p>}
          </li>))}
      </ol>
    </div>
  );
}

export function AttemptHistory({ attempts }: { attempts: AttemptSummary[] }) {
  if (!attempts.length) return null;
  return (
    <div className="mt-5"><h3 className="mb-2 text-base">Your attempts</h3>
      <ul className="divide-y divide-line rounded-xl border border-line bg-ivory text-sm">{attempts.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"><span>Attempt {a.attempt_no} · {fmtDateTime(a.submitted_at)}</span><span className="flex items-center gap-2"><Badge tone={a.passed ? "ok" : "warn"}>{a.percent}% · {a.passed ? "Passed" : "Not passed"}</Badge><Link to={`/attempts/${a.id}`}>Review</Link></span></li>))}</ul></div>
  );
}

/** Takes a quiz: answers are only ever sent to the server, which marks them and returns feedback. */
export function QuizRunner({ quizId, onSubmitted }: { quizId: string; onSubmitted?: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [review, setReview] = useState<AttemptReview | null>(null);
  const [confirm, setConfirm] = useState(false);
  const quiz = useQuery({ queryKey: ["quiz", quizId], queryFn: () => api.get<QuizView>(`/quizzes/${quizId}`), refetchOnMount: "always" });
  const history = useQuery({ queryKey: ["quiz-attempts", quizId], queryFn: () => api.get<AttemptSummary[]>(`/quizzes/${quizId}/attempts`) });
  const submit = useMutation({
    mutationFn: () => api.post<AttemptReview>(`/quizzes/${quizId}/attempts`, { answers }),
    onSuccess: (r) => { setReview(r); setConfirm(false); qc.invalidateQueries(); onSubmitted?.(); window.scrollTo({ top: 0, behavior: "smooth" }); if (r.course_completed) toast.success("Course complete! Your certificate is ready."); },
    onError: (e) => { setConfirm(false); toast.error(errorMessage(e)); },
  });
  if (quiz.isLoading) return <PageSkeleton />;
  if (quiz.error || !quiz.data) return <ErrorState error={quiz.error} retry={quiz.refetch} />;
  const q = quiz.data;
  const set = (qid: string, oid: string, multi: boolean) => setAnswers((a) => ({ ...a, [qid]: multi ? (a[qid]?.includes(oid) ? a[qid].filter((x) => x !== oid) : [...(a[qid] ?? []), oid]) : [oid] }));
  const answered = q.questions.filter((x) => answers[x.id]?.length).length;

  if (review) {
    const canRetry = q.allow_retries && (!q.max_attempts || review.attempt_no < q.max_attempts);
    return (
      <div>
        <ReviewView review={review} />
        <div className="mt-5 flex flex-wrap gap-2">
          {review.certificate_id && review.course_completed && <LinkButton to={`/certificates/${review.certificate_id}`}><Award className="size-4" aria-hidden />View your certificate</LinkButton>}
          {!review.passed && canRetry && <Button variant="secondary" onClick={() => { setReview(null); setAnswers({}); quiz.refetch(); }}><RotateCcw className="size-4" aria-hidden />Try again</Button>}
        </div>
        <AttemptHistory attempts={history.data ?? []} />
      </div>
    );
  }
  return (
    <div>
      {q.preview && <Alert className="mb-4" kind="info">Preview mode: you can look at the questions, but attempts are not recorded.</Alert>}
      <div className="mb-4 rounded-xl border border-line bg-ivory p-4 text-sm"><p>{q.description || "Answer every question, then submit."}</p><p className="mt-1 text-ink-soft">{q.questions.length} questions · {q.total_points} points · pass mark {q.pass_percent}%{q.max_attempts ? ` · ${q.max_attempts} attempts allowed` : q.allow_retries ? " · you can retry" : " · one attempt only"}</p>
        <div className="mt-3" aria-live="polite"><ProgressBar value={(answered / q.questions.length) * 100} label="Questions answered" /><p className="mt-1 text-xs text-ink-muted">{answered} of {q.questions.length} answered</p></div></div>
      {q.blocked_reason ? <Alert kind="warning" title="You cannot take this assessment again">{q.blocked_reason}</Alert> : (
        <form onSubmit={(e) => { e.preventDefault(); answered < q.questions.length ? setConfirm(true) : submit.mutate(); }}>
          <ol className="space-y-4">{q.questions.map((qq, n) => {
            const multi = qq.qtype === "multiple";
            return (
              <li key={qq.id}><fieldset className="rounded-xl border border-line bg-ivory p-4"><legend className="sr-only">Question {n + 1}</legend>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Question {n + 1} · {TYPE_LABEL[qq.qtype]} · {qq.points} {qq.points === 1 ? "point" : "points"}</p>
                {qq.scenario && <p className="mt-2 rounded-lg bg-stone/50 p-3 font-display text-base italic">{qq.scenario}</p>}
                <p className="mt-2 font-medium">{qq.text}</p>
                <div className="mt-3 space-y-2">{qq.options.map((o) => { const on = answers[qq.id]?.includes(o.id); return (
                  <label key={o.id} className={clsx("flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors hover:bg-stone/50", on ? "border-brand-600 bg-brand-50" : "border-line-strong")}>
                    <input type={multi ? "checkbox" : "radio"} name={qq.id} checked={Boolean(on)} onChange={() => set(qq.id, o.id, multi)} className="mt-0.5 size-4 accent-[#526b91]" /><span>{o.text}</span></label>); })}</div>
              </fieldset></li>);
          })}</ol>
          <div className="mt-5 flex items-center gap-3"><Button type="submit" loading={submit.isPending} disabled={q.preview}>Submit answers</Button><span className="text-xs text-ink-muted">You will see the correct answers after you submit.</span></div>
        </form>
      )}
      <AttemptHistory attempts={history.data ?? []} />
      <ConfirmDialog open={confirm} title="Submit with unanswered questions?" message={`You have answered ${answered} of ${q.questions.length} questions. Unanswered questions score zero.`} confirmLabel="Submit anyway" loading={submit.isPending} onConfirm={() => submit.mutate()} onCancel={() => setConfirm(false)} />
    </div>
  );
}
