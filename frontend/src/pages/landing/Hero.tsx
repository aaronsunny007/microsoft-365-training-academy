import { ArrowRight } from "lucide-react";
import { CourseVisual } from "@/components/CourseVisual";
import { LinkButton } from "@/components/ui/primitives";

/** Layered composition of real product concepts: a course, a lesson with a live formula, and the lab's own feedback message. */
function Composition() {
  return (
    <div className="relative mx-auto aspect-[5/5.3] w-full max-w-[520px] lg:max-w-none" aria-hidden>
      <div className="paper absolute inset-x-[6%] inset-y-[4%] rounded-[28px] bg-sage-100" />
      <div className="absolute right-[2%] top-[1%] size-24 rounded-full bg-mustard sm:size-28" />
      <div className="absolute left-[3%] top-[8%] w-[72%] -rotate-3 overflow-hidden rounded-2xl border border-line-strong bg-ivory shadow-lift">
        <CourseVisual app="excel" className="h-44 sm:h-52" showLabel={false} />
        <div className="border-t border-line px-4 py-3"><p className="eyebrow !text-sage-700">Spreadsheets</p><p className="font-display text-lg leading-tight">Excel Fundamentals</p></div>
      </div>
      <div className="absolute bottom-[5%] right-[3%] w-[64%] rotate-2 rounded-2xl border border-line-strong bg-ivory p-4 shadow-lift">
        <p className="eyebrow eyebrow-blue">Lesson 5 · Basic formulas</p>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2"><span className="font-serif text-sm italic text-ink-muted">fx</span><span className="font-mono text-[13px]">=SUM(B2:E2)</span></div>
        <div className="mt-2 flex items-center justify-between rounded-lg bg-sage-100 px-3 py-2"><span className="font-mono text-xs text-sage-700">F2</span><span className="font-mono text-lg font-medium text-sage-700">19</span></div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone"><div className="h-full w-[62%] rounded-full bg-brand-600" /></div>
      </div>
      <div className="absolute bottom-[41%] right-[-1%] max-w-[44%] -rotate-2 rounded-xl bg-terracotta-600 px-3.5 py-2.5 text-ivory shadow-lift">
        <p className="font-display text-sm italic leading-snug sm:text-base">“Well done. You can now complete this lesson.”</p>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section aria-labelledby="hero-h" className="overflow-hidden pb-16 pt-8 sm:pt-14 lg:pb-24">
      <div className="container-ed grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
        <div className="rise">
          <p className="eyebrow">Practical Microsoft 365 learning</p>
          <h1 id="hero-h" className="display-xl mt-5 text-balance">Make everyday technology <em>work for you.</em></h1>
          <p className="lede mt-7 max-w-xl">Practical Microsoft 365 learning designed to build confidence, develop workplace skills and turn everyday tasks into second nature.</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <LinkButton to="/login" variant="accent" size="md" className="!h-12 !px-7 text-base">Start learning <ArrowRight className="size-4" aria-hidden /></LinkButton>
            <a href="#courses" className="link-arrow text-base">Explore the courses <span aria-hidden><ArrowRight className="size-4" /></span></a>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
            {[["4", "learning areas"], ["Hands-on", "practice labs"], ["Instant", "feedback"]].map(([a, b]) => <div key={b}><dt className="font-display text-2xl">{a}</dt><dd className="text-xs text-ink-muted">{b}</dd></div>)}
          </dl>
        </div>
        <div className="rise [animation-delay:150ms]"><Composition /></div>
      </div>
    </section>
  );
}
