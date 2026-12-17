import { ArrowRight, BookOpen, Check, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { fmtMinutes, cap } from "@/lib/format";
import type { CourseCard as Course } from "@/lib/types";
import { CourseVisual } from "./CourseVisual";
import { ProgressBar } from "./ui/feedback";
import { Badge } from "./ui/primitives";

export function CourseCard({ course }: { course: Course }) {
  const e = course.enrolment;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-ivory shadow-card transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift">
      <CourseVisual app={course.category?.app_key} className="h-36" />
      <div className="flex flex-1 flex-col p-5">
        <p className="eyebrow">{course.category?.name ?? "Uncategorised"}</p>
        <h3 className="mt-1.5 text-xl leading-snug"><Link to={`/courses/${course.slug}`} className="text-ink no-underline after:absolute after:inset-0 hover:underline">{course.title}</Link></h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{course.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
          <Badge>{cap(course.level)}</Badge>
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{fmtMinutes(course.estimated_minutes)}</span>
          <span className="inline-flex items-center gap-1"><BookOpen className="size-3.5" aria-hidden />{course.lesson_count} lessons</span>
          {course.status !== "published" && <Badge tone="warn">{cap(course.status)}</Badge>}
        </div>
        <p className="mt-2 text-xs text-ink-muted">Trainer: {course.trainer.name}</p>
        <div className="mt-auto pt-5">
          <div className="border-t border-line pt-4">{e ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-ink-soft">{e.status === "completed" && <Check className="size-3.5 text-sage-700" aria-hidden />}{e.status === "completed" ? "Course complete" : "Your progress"}</span>
                <span className="font-mono font-medium">{e.progress_percent}%</span>
              </div>
              <ProgressBar value={e.progress_percent} label={`${course.title} progress`} tone={e.status === "completed" ? "ok" : "brand"} />
            </div>
          ) : <span className="link-arrow text-sm">View course <span aria-hidden><ArrowRight className="size-4" /></span></span>}</div>
        </div>
      </div>
    </article>
  );
}
