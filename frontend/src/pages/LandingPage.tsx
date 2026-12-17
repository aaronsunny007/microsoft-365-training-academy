import { BarChart3, FileText, GraduationCap, Presentation, ShieldCheck, Table2, Users } from "lucide-react";
import { useTitle } from "@/components/ui/layout";
import { LinkButton } from "@/components/ui/primitives";

const AREAS = [
  { icon: Table2, title: "Excel", text: "Formulas, functions and charts, practised in an interactive spreadsheet lab that checks your work." },
  { icon: FileText, title: "Word", text: "Styles, tables and page layout for letters, agendas and reports that look professional." },
  { icon: Presentation, title: "PowerPoint", text: "Plan, design and present clear, accessible slides." },
  { icon: Users, title: "Teams and OneDrive", text: "Chat, meetings, file sharing and version history for everyday collaboration." },
];

export function LandingPage() {
  useTitle("Practical workplace digital skills");
  return (
    <div className="min-h-screen bg-white">
      <a href="#main" className="skip-link">Skip to main content</a>
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <span className="flex items-center gap-2 font-semibold"><GraduationCap className="size-6" aria-hidden />M365 Training Academy</span>
          <LinkButton to="/login" variant="secondary" size="sm">Sign in</LinkButton>
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:pt-16">
          <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white sm:text-4xl">Become confident with the Microsoft 365 apps you use every day</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">Structured courses, short lessons, realistic workplace practice and clear feedback. Trainers see who has completed training and where extra support is needed.</p>
          <div className="mt-7 flex flex-wrap gap-3"><LinkButton to="/login" size="md" className="!bg-white !text-navy-900 hover:!bg-brand-50">Sign in to start learning</LinkButton></div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-xl">What you can learn</h2>
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AREAS.map((a) => (
            <li key={a.title} className="rounded-lg border border-line bg-white p-5 shadow-card"><a.icon className="size-6 text-brand-600" aria-hidden /><h3 className="mt-3 text-base">{a.title}</h3><p className="mt-1 text-sm text-ink-soft">{a.text}</p></li>
          ))}
        </ul>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-lg bg-surface p-6"><h2 className="flex items-center gap-2 text-lg"><BarChart3 className="size-5 text-brand-600" aria-hidden />For trainers</h2><p className="mt-2 text-sm text-ink-soft">Build courses from lessons, exercises and assessments. Publish when ready, then track progress, results and learners who may need support. Export reports as CSV.</p></section>
          <section className="rounded-lg bg-surface p-6"><h2 className="flex items-center gap-2 text-lg"><ShieldCheck className="size-5 text-brand-600" aria-hidden />Privacy and honesty</h2><p className="mt-2 text-sm text-ink-soft">This is an independent demonstrator. It uses fictional people and data, never asks for Microsoft passwords and does not connect to any real Microsoft 365 account. Certificates are platform completion records, not Microsoft qualifications.</p></section>
        </div>
      </main>
      <footer className="border-t border-line px-5 py-5 text-center text-xs text-ink-muted">Independent educational project. Not affiliated with, endorsed by or sponsored by Microsoft. Microsoft 365, Excel, Word, PowerPoint, Teams and OneDrive are trademarks of Microsoft.</footer>
    </div>
  );
}
