export type Role = "learner" | "trainer" | "admin";
export type Level = "beginner" | "intermediate" | "advanced";
export type AppKey = "excel" | "word" | "powerpoint" | "teams" | "general";

export interface User { id: string; email: string; role: Role; is_active: boolean; full_name: string; job_title: string; department: string; last_login_at: string | null }
export interface Category { id: string; name: string; app_key: AppKey; description?: string; sort_order?: number; is_active?: boolean; courses?: number }
export interface Enrolment { status: "active" | "completed"; progress_percent: number; completed_at: string | null; last_lesson_id: string | null }
export interface CourseCard {
  id: string; slug: string; title: string; summary: string; level: Level; status: "draft" | "published" | "archived"; estimated_minutes: number; lesson_count: number;
  category: Category | null; trainer: { id: string; name: string; job_title: string }; published_at: string | null; enrolment: Enrolment | null; enrolment_count?: number;
}
export interface LessonStub { id: string; title: string; summary: string; estimated_minutes: number; required: boolean; completed: boolean }
export interface CourseDetail extends CourseCard {
  description: string; objectives: string[]; prerequisites: string; reviewed_at: string | null; completion_rules: string[];
  final_quiz: { id: string; title: string; pass_percent: number } | null;
  modules: { id: string; title: string; description: string; lessons: LessonStub[] }[];
  announcements: { id: string; title: string; body: string; created_at: string; author: { name: string } }[];
}
export interface Paged<T> { items: T[]; total: number; page: number; page_size: number }

export interface Block {
  type: "heading" | "text" | "steps" | "callout" | "image" | "diagram" | "video" | "link" | "task" | "table" | "example";
  text?: string; title?: string; level?: number; items?: string[]; variant?: "info" | "tip" | "warning"; url?: string; alt?: string; caption?: string;
  label?: string; headers?: string[]; rows?: string[][];
}
export interface Resource { id: string; name: string; description: string; kind: "file" | "link"; url: string | null; size_bytes: number; mime_type: string | null }

export interface ExcelCheck { id: string; description: string }
export interface ExcelConfig { objective: string; scenario: string; instructions: string[]; dataset: Record<string, string | number>; checks: ExcelCheck[]; rows: number; cols: number; chart: boolean; widths?: Record<string, number> }
export interface ExerciseBase { id: string; title: string; passed: boolean }
export type Exercise =
  | (ExerciseBase & { kind: "excel"; config: ExcelConfig })
  | (ExerciseBase & { kind: "sequence"; config: { prompt: string; items: { id: string; text: string }[] } })
  | (ExerciseBase & { kind: "checklist"; config: { intro: string; items: { id: string; text: string }[] } });
export interface CheckResult { id: string; description: string; passed: boolean; feedback: string }
export interface ExerciseResult { passed: boolean; results: CheckResult[]; attempt_no: number; preview: boolean }

export interface Lesson {
  id: string; title: string; summary: string; objectives: string[]; content: Block[]; estimated_minutes: number; required: boolean;
  module: { id: string; title: string }; course: { id: string; slug: string; title: string }; preview: boolean; status: "not_started" | "in_progress" | "completed";
  resources: Resource[]; exercises: Exercise[]; quizzes: { id: string; title: string; pass_percent: number; attempts: number }[];
  prev_id: string | null; next_id: string | null; position: number; total_lessons: number;
}
export interface CourseProgress {
  progress: { lessons_required: number; lessons_completed: number; assessments_required: number; assessments_passed: number; percent: number; complete: boolean; completed_lesson_ids: string[]; next_lesson_id: string | null };
  quizzes: { id: string; title: string; is_final: boolean; pass_percent: number; attempts: AttemptSummary[] }[];
  certificate: { id: string; reference: string; issued_at: string } | null;
}
export interface AttemptSummary { id: string; attempt_no: number; score: number; max_score: number; percent: number; passed: boolean; submitted_at: string }
export interface QuizView {
  id: string; title: string; description: string; is_final: boolean; pass_percent: number; allow_retries: boolean; max_attempts: number | null; total_points: number;
  attempts_used: number; blocked_reason: string | null; preview: boolean;
  questions: { id: string; text: string; scenario: string | null; qtype: "single" | "multiple" | "truefalse" | "scenario"; points: number; options: { id: string; text: string }[] }[];
}
export interface AttemptReview {
  id: string; quiz_id: string; quiz_title: string; is_final: boolean; attempt_no: number; score: number; max_score: number; percent: number; passed: boolean; pass_percent: number;
  submitted_at: string; quiz_version: number; course_completed?: boolean; certificate_id?: string | null; learner?: { id: string; name: string };
  questions: { id: string; text: string; scenario: string | null; qtype: string; points: number; explanation: string; is_correct: boolean; awarded_points: number; selected_option_ids: string[]; options: { id: string; text: string; is_correct: boolean }[] }[];
}
export interface Dashboard {
  stats: { enrolled: number; completed: number; in_progress: number; overall_progress: number; lessons_completed: number; avg_quiz_percent: number | null; quizzes_passed: number; attempts: number };
  continue: { course: CourseCard; lesson: { id: string; title: string } | null } | null;
  courses: CourseCard[]; recent_lessons: { lesson_id: string; title: string; course_title: string; status: string; last_viewed_at: string }[];
  assignments: { id: string; course_id: string; course_title: string; due_date: string | null; note: string; done: boolean }[];
  recent_attempts: { id: string; quiz_title: string; course_title: string; percent: number; passed: boolean; submitted_at: string }[]; recommended: CourseCard[];
}
export interface CertificateData { id: string; reference: string; issued_at: string; learner_name: string; course_title: string; course_minutes: number; organisation: string; signatory: string; disclaimer: string }
export interface CertificateStub { id: string; reference: string; issued_at: string; course_title: string; course_id: string }
export interface ResultRow extends AttemptSummary { quiz_id: string; quiz_title: string; course_title: string; is_final: boolean }

// trainer / admin
export interface EditorLesson { id: string; title: string; summary: string; estimated_minutes: number; required: boolean; blocks: number; exercises: number; resources: number; quizzes: number }
export interface EditorCourse extends CourseCard {
  description: string; objectives: string[]; prerequisites: string; category_id: string | null; enrolment_count: number; reviewed_at: string | null;
  modules: { id: string; title: string; description: string; lessons: EditorLesson[] }[];
  quizzes: { id: string; title: string; is_final: boolean; lesson_id: string | null; questions: number; pass_percent: number }[];
}
export interface TrainerLesson {
  id: string; module_id: string; course_id: string; title: string; summary: string; objectives: string[]; content: Block[]; estimated_minutes: number; required: boolean;
  resources: Resource[]; exercises: { id: string; title: string; kind: string; config: Record<string, unknown> }[]; quizzes: { id: string; title: string; questions: number }[];
}
export interface QuizEdit {
  id?: string; title: string; description: string; lesson_id: string | null; is_final: boolean; pass_percent: number; allow_retries: boolean; max_attempts: number | null; shuffle_questions: boolean; version?: number;
  questions: { id?: string; text: string; scenario: string | null; qtype: "single" | "multiple" | "truefalse" | "scenario"; points: number; explanation: string; options: { id?: string; text: string; is_correct: boolean }[] }[];
}
export interface LearnerRow {
  user_id: string; name: string; email: string; department: string; status: string; progress_percent: number; lessons_completed: number; lessons_required: number;
  best_score: number | null; attempts: number; enrolled_at: string; completed_at: string | null; last_activity_at: string; needs_support: boolean; support_reasons: string[];
}
export interface CourseReport {
  course: { id: string; title: string; status: string }; summary: { enrolments: number; completed: number; needs_support: number; avg_progress: number };
  learners: LearnerRow[]; question_difficulty: { question_id: string; text: string; answered: number; correct: number; percent_correct: number }[];
}
export interface Overview {
  totals: { learners: number; courses: number; published_courses: number; active_enrolments: number; completed_enrolments: number; completion_rate: number | null; pass_rate: number | null; avg_score: number | null };
  courses: { course_id: string; title: string; status: string; enrolments: number; completed: number; avg_progress: number; avg_score: number | null; pass_rate: number | null }[];
  progress_distribution: { label: string; value: number }[]; support: (LearnerRow & { course_id: string; course_title: string })[]; definitions: Record<string, string>;
}
export interface AdminStats {
  users_by_role: Record<string, number>; active_users: number; inactive_users: number; courses_by_status: Record<string, number>; enrolments: number; completions: number;
  certificates: number; quiz_attempts: number; quiz_pass_rate: number | null; categories: number;
}
export interface AuditEntry { id: string; actor: string; action: string; target_type: string; target_id: string; detail: Record<string, unknown>; created_at: string }
