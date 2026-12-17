import clsx from "clsx";
import { BookOpen, FileText, Presentation, Table2, Users } from "lucide-react";
import type { AppKey } from "@/lib/types";

const APPS: Record<AppKey, { icon: typeof Table2; bg: string; fg: string; label: string }> = {
  excel: { icon: Table2, bg: "bg-emerald-50", fg: "text-emerald-800", label: "Spreadsheets" },
  word: { icon: FileText, bg: "bg-blue-50", fg: "text-blue-800", label: "Documents" },
  powerpoint: { icon: Presentation, bg: "bg-orange-50", fg: "text-orange-800", label: "Presentations" },
  teams: { icon: Users, bg: "bg-indigo-50", fg: "text-indigo-800", label: "Collaboration" },
  general: { icon: BookOpen, bg: "bg-slate-100", fg: "text-slate-700", label: "Digital skills" },
};

/** Course thumbnail: a tinted panel with a simple icon. Decorative, so it is hidden from assistive technology. */
export function CourseVisual({ app = "general", className }: { app?: AppKey; className?: string }) {
  const a = APPS[app] ?? APPS.general;
  return (
    <div aria-hidden className={clsx("relative flex items-center justify-center overflow-hidden", a.bg, className)}>
      <a.icon className={clsx("size-12", a.fg)} strokeWidth={1.4} />
      <span className={clsx("absolute bottom-2 left-3 text-[11px] font-semibold uppercase tracking-wider opacity-70", a.fg)}>{a.label}</span>
    </div>
  );
}
