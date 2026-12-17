import { ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_THEME, CourseVisual } from "@/components/CourseVisual";
import { Reveal } from "@/components/Reveal";
import type { AppKey } from "@/lib/types";

// Levels and durations mirror the starter courses seeded with the platform.
const AREAS: { app: AppKey; title: string; text: string; level: string; time: string }[] = [
  { app: "excel", title: "Excel", text: "Formulas, functions and charts, practised in an interactive spreadsheet lab that checks your work.", level: "Beginner", time: "2 h 30 min" },
  { app: "word", title: "Word", text: "Styles, tables and page layout for letters, agendas and reports that look professional.", level: "Intermediate", time: "2 h" },
  { app: "powerpoint", title: "PowerPoint", text: "Plan, design and present clear, accessible slides that carry a single message.", level: "Beginner", time: "1 h 50 min" },
  { app: "teams", title: "Teams and OneDrive", text: "Chat, meetings, file sharing and version history for everyday collaboration.", level: "Beginner", time: "2 h" },
];

export function Courses() {
  return (
    <section id="courses" aria-labelledby="courses-h" className="section-y scroll-mt-20 border-t border-line">
      <div className="container-ed">
        <Reveal className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
          <div><p className="eyebrow">The curriculum</p><h2 id="courses-h" className="display-lg mt-3 max-w-2xl text-balance">Four areas of everyday work, taught <em>properly.</em></h2></div>
          <p className="max-w-sm text-ink-soft">Each course is built from short lessons, workplace practice and a final assessment.</p>
        </Reveal>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-12">
          {AREAS.map((a, i) => (
            <li key={a.app} className={i === 0 ? "lg:col-span-7" : i === 1 ? "lg:col-span-5" : i === 2 ? "lg:col-span-5" : "lg:col-span-7"}>
              <Reveal delay={(i % 2) * 90} className="h-full">
                <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-ivory shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <CourseVisual app={a.app} className={i === 0 || i === 3 ? "h-56 sm:h-64" : "h-56"} />
                  <div className="flex flex-1 flex-col p-6">
                    <p className="eyebrow" style={{ color: APP_THEME[a.app].fg }}>{APP_THEME[a.app].label}</p>
                    <h3 className="mt-1.5 text-3xl">{a.title}</h3>
                    <p className="mt-2 text-ink-soft">{a.text}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                      <p className="flex items-center gap-3 font-mono text-xs text-ink-muted"><span className="rounded-full bg-stone px-2.5 py-1 font-sans font-semibold text-ink-soft">{a.level}</span><span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{a.time}</span></p>
                      <Link to="/login" className="link-arrow text-sm after:absolute after:inset-0">Sign in to begin<span className="sr-only"> the {a.title} course</span> <span aria-hidden><ArrowRight className="size-4" /></span></Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
