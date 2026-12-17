import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Alert, ErrorState, PageSkeleton, useToast } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/layout";
import { Badge, Button, Card, CheckField, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { EditorCourse, QuizEdit } from "@/lib/types";

type Q = QuizEdit["questions"][number];
const blankQ = (qtype: Q["qtype"] = "single"): Q => ({ text: "", scenario: qtype === "scenario" ? "" : null, qtype, points: 1, explanation: "",
  options: qtype === "truefalse" ? [{ text: "True", is_correct: true }, { text: "False", is_correct: false }] : [{ text: "", is_correct: true }, { text: "", is_correct: false }] });

export default function QuizBuilder() {
  const { id = "" } = useParams();
  const [sp] = useSearchParams();
  const isNew = id === "new";
  const quiz = useQuery({ queryKey: ["editor-quiz", id], enabled: !isNew, queryFn: () => api.get<QuizEdit & { course_id: string }>(`/trainer/quizzes/${id}`) });
  const courseId = isNew ? sp.get("course") ?? "" : quiz.data?.course_id ?? "";
  const course = useQuery({ queryKey: ["editor-course", courseId], enabled: !!courseId, queryFn: () => api.get<EditorCourse>(`/trainer/courses/${courseId}`) });
  if (!isNew && quiz.isLoading) return <PageSkeleton />;
  if (!isNew && (quiz.error || !quiz.data)) return <ErrorState error={quiz.error} retry={quiz.refetch} />;
  if (!courseId) return <Alert kind="error" title="No course selected">Open the assessment from a course.</Alert>;
  if (course.isLoading) return <PageSkeleton />;
  if (course.error || !course.data) return <ErrorState error={course.error} retry={course.refetch} />;
  const initial: QuizEdit = quiz.data ?? { title: "", description: "", lesson_id: sp.get("lesson"), is_final: !sp.get("lesson"), pass_percent: 70, allow_retries: true, max_attempts: null, shuffle_questions: false, questions: [blankQ()] };
  return <Builder key={id} quizId={isNew ? null : id} course={course.data} initial={initial} />;
}

function Builder({ quizId, course, initial }: { quizId: string | null; course: EditorCourse; initial: QuizEdit }) {
  const toast = useToast();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [q, setQ] = useState<QuizEdit>(initial);
  const [problems, setProblems] = useState<string[]>([]);
  const lessons = course.modules.flatMap((m) => m.lessons);
  const set = (p: Partial<QuizEdit>) => setQ((x) => ({ ...x, ...p }));
  const setQuestion = (i: number, p: Partial<Q>) => setQ((x) => ({ ...x, questions: x.questions.map((y, j) => (j === i ? { ...y, ...p } : y)) }));

  const changeType = (i: number, qtype: Q["qtype"]) => {
    const cur = q.questions[i];
    const keep = qtype === "truefalse" ? blankQ("truefalse").options : cur.options.length >= 2 ? cur.options : blankQ().options;
    const fixed = qtype === "multiple" ? keep : keep.map((o, k) => ({ ...o, is_correct: qtype === "truefalse" ? o.is_correct : k === Math.max(0, keep.findIndex((z) => z.is_correct)) }));
    setQuestion(i, { qtype, options: fixed, scenario: qtype === "scenario" ? cur.scenario ?? "" : cur.scenario });
  };
  const setOpt = (i: number, k: number, p: Partial<Q["options"][number]>) => setQuestion(i, { options: q.questions[i].options.map((o, j) => (j === k ? { ...o, ...p } : o)) });
  const markCorrect = (i: number, k: number, on: boolean) => {
    const multi = q.questions[i].qtype === "multiple";
    setQuestion(i, { options: q.questions[i].options.map((o, j) => ({ ...o, is_correct: multi ? (j === k ? on : o.is_correct) : j === k })) });
  };

  const save = useMutation({
    mutationFn: () => {
      const body = { ...q, title: q.title.trim(), lesson_id: q.is_final ? null : q.lesson_id, max_attempts: q.allow_retries ? q.max_attempts : 1,
        questions: q.questions.map((x) => ({ ...x, scenario: x.qtype === "scenario" ? x.scenario : null, options: x.options.map((o) => ({ ...o, text: o.text.trim() })) })) };
      return quizId ? api.put<{ id: string }>(`/trainer/quizzes/${quizId}`, body) : api.post<{ id: string }>(`/trainer/courses/${course.id}/quizzes`, body);
    },
    onSuccess: (r) => {
      toast.success("Assessment saved.");
      qc.invalidateQueries({ queryKey: ["editor-course", course.id] });
      qc.invalidateQueries({ queryKey: ["editor-quiz"] });
      if (!quizId) nav(`/trainer/quizzes/${r.id}`, { replace: true });
      setProblems([]);
    },
    onError: (e) => { setProblems(e instanceof ApiError && e.details?.length ? e.details.map((d) => `${d.field.replace(/^body\./, "").replace(/\./g, " › ")}: ${d.message}`) : [errorMessage(e)]); window.scrollTo({ top: 0, behavior: "smooth" }); },
  });
  const total = q.questions.reduce((s, x) => s + x.points, 0);
  return (
    <>
      <PageHeader title={quizId ? "Edit assessment" : "New assessment"} crumbs={[{ label: "My courses", to: "/trainer/courses" }, { label: course.title, to: `/trainer/courses/${course.id}?tab=assessments` }, { label: "Assessment" }]}
        subtitle={quizId ? "Changing questions starts a new version. Earlier attempts keep the version they were marked against." : undefined}
        actions={<Button loading={save.isPending} onClick={() => save.mutate()}>Save assessment</Button>} />
      {problems.length > 0 && <Alert kind="error" className="mb-4" title="Please fix these problems"><ul className="list-disc pl-5">{problems.map((m) => <li key={m}>{m}</li>)}</ul></Alert>}
      <Card className="mb-6 space-y-4 p-5">
        <h2 className="text-base">Settings</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><TextField label="Title" value={q.title} onChange={(e) => set({ title: e.target.value })} /><TextField label="Pass mark (%)" type="number" min={1} max={100} value={q.pass_percent} onChange={(e) => set({ pass_percent: Number(e.target.value) })} /></div>
        <TextField label="Description" value={q.description} onChange={(e) => set({ description: e.target.value })} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Type" value={q.is_final ? "final" : "check"} onChange={(e) => set({ is_final: e.target.value === "final", lesson_id: e.target.value === "final" ? null : lessons[0]?.id ?? null })}><option value="final">Final assessment (needed to complete the course)</option><option value="check">Knowledge check for a lesson</option></SelectField>
          {!q.is_final && <SelectField label="Lesson" value={q.lesson_id ?? ""} onChange={(e) => set({ lesson_id: e.target.value || null })}>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</SelectField>}
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <CheckField label="Allow retries" checked={q.allow_retries} onChange={(e) => set({ allow_retries: e.target.checked })} />
          {q.allow_retries && <TextField label="Maximum attempts (blank = unlimited)" type="number" min={1} value={q.max_attempts ?? ""} onChange={(e) => set({ max_attempts: e.target.value ? Number(e.target.value) : null })} />}
          <CheckField label="Shuffle question order" checked={q.shuffle_questions} onChange={(e) => set({ shuffle_questions: e.target.checked })} />
        </div>
      </Card>
      <h2 className="mb-2 text-base">Questions <span className="text-sm font-normal text-ink-muted">({q.questions.length} questions · {total} points)</span></h2>
      <ol className="space-y-4">
        {q.questions.map((x, i) => (
          <li key={x.id ?? i}><Card className="space-y-3 p-4" aria-label={`Question ${i + 1}`}>
            <div className="flex items-center justify-between"><Badge tone="brand">Question {i + 1}</Badge><Button size="sm" variant="ghost" disabled={q.questions.length === 1} aria-label={`Delete question ${i + 1}`} onClick={() => setQ((z) => ({ ...z, questions: z.questions.filter((_, j) => j !== i) }))}><Trash2 className="size-4 text-bad" /></Button></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_190px_90px]">
              <TextArea label="Question" rows={2} value={x.text} onChange={(e) => setQuestion(i, { text: e.target.value })} />
              <SelectField label="Type" value={x.qtype} onChange={(e) => changeType(i, e.target.value as Q["qtype"])}><option value="single">Single answer</option><option value="multiple">Multiple answers</option><option value="truefalse">True or false</option><option value="scenario">Scenario</option></SelectField>
              <TextField label="Points" type="number" min={1} max={20} value={x.points} onChange={(e) => setQuestion(i, { points: Number(e.target.value) })} />
            </div>
            {x.qtype === "scenario" && <TextArea label="Scenario" rows={3} value={x.scenario ?? ""} onChange={(e) => setQuestion(i, { scenario: e.target.value })} />}
            <fieldset><legend className="mb-1 text-sm font-medium">Answer options <span className="font-normal text-ink-muted">({x.qtype === "multiple" ? "tick every correct answer" : "choose the correct answer"})</span></legend>
              <div className="space-y-2">{x.options.map((o, k) => (
                <div key={o.id ?? k} className="flex items-center gap-2">
                  <input type={x.qtype === "multiple" ? "checkbox" : "radio"} name={`correct-${i}`} className="size-4 accent-brand-600" checked={o.is_correct} aria-label={`Option ${k + 1} is correct`} onChange={(e) => markCorrect(i, k, e.target.checked)} />
                  <input aria-label={`Option ${k + 1} text`} className="h-10 flex-1 rounded-md border border-line px-3 text-sm" value={o.text} readOnly={x.qtype === "truefalse"} onChange={(e) => setOpt(i, k, { text: e.target.value })} />
                  {x.qtype !== "truefalse" && <Button size="sm" variant="ghost" disabled={x.options.length <= 2} aria-label={`Remove option ${k + 1}`} onClick={() => setQuestion(i, { options: x.options.filter((_, j) => j !== k) })}><Trash2 className="size-4" /></Button>}
                </div>))}
              </div>
              {x.qtype !== "truefalse" && x.options.length < 8 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setQuestion(i, { options: [...x.options, { text: "", is_correct: false }] })}><Plus className="size-4" aria-hidden />Add option</Button>}
            </fieldset>
            <TextArea label="Explanation shown after marking" rows={2} value={x.explanation} onChange={(e) => setQuestion(i, { explanation: e.target.value })} />
          </Card></li>
        ))}
      </ol>
      <div className="mt-4 flex gap-2"><Button variant="secondary" onClick={() => setQ((z) => ({ ...z, questions: [...z.questions, blankQ()] }))}><Plus className="size-4" aria-hidden />Add question</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Save assessment</Button></div>
    </>
  );
}
