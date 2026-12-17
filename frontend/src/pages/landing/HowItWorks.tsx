import { BarChart3, Compass, PencilRuler, PlayCircle } from "lucide-react";
import { Reveal } from "@/components/Reveal";

const STEPS = [
  { n: "01", icon: Compass, title: "Discover", text: "Find the skills you want to develop." },
  { n: "02", icon: PlayCircle, title: "Learn", text: "Follow structured lessons and practical demonstrations." },
  { n: "03", icon: PencilRuler, title: "Practise", text: "Apply your knowledge using workplace scenarios." },
  { n: "04", icon: BarChart3, title: "Progress", text: "Complete assessments and monitor your development." },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-h" className="section-y scroll-mt-20 border-t border-line bg-ivory">
      <div className="container-ed">
        <Reveal className="max-w-2xl"><p className="eyebrow">How it works</p><h2 id="how-h" className="display-lg mt-3 text-balance">A clear path from <em>curious</em> to confident.</h2></Reveal>
        <ol className="relative mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          <span aria-hidden className="absolute left-0 right-0 top-[34px] hidden h-px bg-line-strong lg:block" />
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={i * 110} className="relative">
                <div className="relative z-10 mb-6 flex items-end justify-between bg-ivory pr-4 lg:inline-flex lg:pr-6">
                  <span className="font-display text-7xl font-light leading-none text-terracotta [font-variation-settings:'opsz'_144]">{s.n}</span>
                </div>
                <s.icon className="mb-3 size-6 text-brand-600" aria-hidden />
                <h3 className="text-2xl">{s.title}</h3>
                <p className="mt-2 max-w-[22ch] text-ink-soft">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
