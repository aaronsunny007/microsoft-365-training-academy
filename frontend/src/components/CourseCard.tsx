import { BookOpen, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { fmtMinutes, cap } from "@/lib/format";
import type { CourseCard as Course } from "@/lib/types";
import { CourseVisual } from "./CourseVisual";
import { ProgressBar } from "./ui/feedback";
import { Badge } from "./ui/primitives";

export function CourseCard({ course }: { course: Course }) {
  const e = course.enrolment;
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card transition-shadow hover:shadow-pop">
      <CourseVisual app={course.category?.app_key} className="h-28" />
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone="brand">{course.category?.name ?? "Uncategorised"}</Badge>
          <Badge>{cap(course.level)}</Badge>
          {e?.status === "completed" && <Badge tone="ok">Completed</Badge>}
          {course.status !== "published" && <Badge tone="warn">{cap(course.status)}</Badge>}
        </div>
        <h3 className="text-base leading-snug"><Link to={`/courses/${course.slug}`} className="text-ink no-underline after:absolute after:inset-0 hover:text-brand-700">{course.title}</Link></h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{course.summary}</p>
        <div className="mt-3 flex items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{fmtMinutes(course.estimated_minutes)}</span>
          <span className="inline-flex items-center gap-1"><BookOpen className="size-3.5" aria-hidden />{course.lesson_count} lessons</span>
        </div>
        <p className="mt-1 text-xs text-ink-muted">Trainer: {course.trainer.name}</p>
        <div className="mt-auto pt-4">
          {e ? (
            <div><div className="mb-1 flex justify-between text-xs"><span className="text-ink-soft">{e.status === "completed" ? "Course complete" : "Your progress"}</span><span className="font-medium">{e.progress_percent}%</span></div>
              <ProgressBar value={e.progress_percent} label={`${course.title} progress`} tone={e.status === "completed" ? "ok" : "brand"} /></div>
          ) : <span className="text-sm font-medium text-brand-700">View course →</span>}
        </div>
      </div>
    </article>
  );
}
