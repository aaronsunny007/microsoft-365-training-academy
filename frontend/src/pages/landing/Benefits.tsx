import { BarChart3, ClipboardCheck, Layers, MessageSquareText, MousePointerClick, Wrench } from "lucide-react";
import { Reveal } from "@/components/Reveal";

const ITEMS = [
  { icon: Wrench, title: "Practical training", text: "Every lesson ties back to a task you might actually meet at work." },
  { icon: Layers, title: "Structured learning", text: "Courses are split into modules and short lessons, in a sensible order." },
  { icon: MousePointerClick, title: "Interactive exercises", text: "Practise in a working spreadsheet lab, ordering tasks and checklists." },
  { icon: MessageSquareText, title: "Clear feedback", text: "Each check tells you what passed and what to fix, in plain language." },
  { icon: BarChart3, title: "Progress monitoring", text: "See completed lessons, assessment results and what to do next." },
  { icon: ClipboardCheck, title: "Trainer support", text: "Trainers see who has finished and who may need extra help." },
];

export function Benefits() {
  return (
    <section id="about" aria-labelledby="about-h" className="section-y scroll-mt-20 border-t border-line">
      <div className="container-ed grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal>
          <p className="eyebrow">About the academy</p>
          <h2 id="about-h" className="display-lg mt-3 text-balance">Learning that respects <em>your time.</em></h2>
          <p className="lede mt-6">M365 Academy is an independent educational project. It uses fictional people and data, never asks for Microsoft passwords and does not connect to any real Microsoft 365 account. Certificates are platform completion records, not Microsoft qualifications.</p>
        </Reveal>
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
          {ITEMS.map((b, i) => (
            <li key={b.title} className="bg-surface">
              <Reveal delay={(i % 2) * 80} className="h-full p-6 transition-colors hover:bg-ivory">
                <b.icon className="size-6 text-terracotta-600" aria-hidden />
                <h3 className="mt-4 text-xl">{b.title}</h3>
                <p className="mt-1.5 text-sm text-ink-soft">{b.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
