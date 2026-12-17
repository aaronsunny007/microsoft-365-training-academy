import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "@/components/Brand";
import { Reveal } from "@/components/Reveal";
import { LinkButton } from "@/components/ui/primitives";

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-h" className="px-4 pb-16 sm:px-8 sm:pb-24">
      <Reveal className="paper container-ed relative overflow-hidden rounded-[28px] bg-ink px-6 py-16 text-center sm:px-14 sm:py-24" >
        <div aria-hidden className="absolute -left-16 -top-16 size-56 rounded-full bg-terracotta/90" />
        <div aria-hidden className="absolute -bottom-20 -right-10 size-64 rounded-full bg-brand-600/80" />
        <div aria-hidden className="absolute bottom-10 left-[14%] size-10 rounded-full bg-mustard" />
        <div className="relative">
          <h2 id="cta-h" className="display-lg mx-auto max-w-2xl text-balance !text-ivory">Ready when <em className="!text-mustard">you are.</em></h2>
          <p className="mx-auto mt-5 max-w-lg text-lg text-ivory/80">Sign in with the account your administrator gave you and pick up your first lesson in minutes.</p>
          <div className="mt-9"><LinkButton to="/login" variant="secondary" className="!h-12 !px-8 text-base">Explore the academy <ArrowRight className="size-4" aria-hidden /></LinkButton></div>
        </div>
      </Reveal>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-line bg-ivory">
      <div className="container-ed grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div><Brand /><p className="mt-4 max-w-xs text-sm text-ink-soft">Practical workplace digital skills, taught in short lessons with hands-on practice.</p></div>
        <nav aria-label="Footer: explore"><h2 className="eyebrow !text-ink-muted">Explore</h2><ul className="mt-3 space-y-2 text-sm">{[["Courses", "#courses"], ["How it works", "#how"], ["Excel Learning Lab", "#lab"], ["About the academy", "#about"]].map(([l, h]) => <li key={h}><a href={h} className="text-ink-soft no-underline hover:text-ink hover:underline">{l}</a></li>)}</ul></nav>
        <nav aria-label="Footer: account"><h2 className="eyebrow !text-ink-muted">Account</h2><ul className="mt-3 space-y-2 text-sm"><li><Link to="/login" className="text-ink-soft no-underline hover:text-ink hover:underline">Sign in</Link></li></ul></nav>
      </div>
      <p className="container-ed border-t border-line py-6 text-xs leading-relaxed text-ink-muted">Independent educational project. Not affiliated with, endorsed by or sponsored by Microsoft. Microsoft 365, Excel, Word, PowerPoint, Teams and OneDrive are trademarks of Microsoft. All people and data are fictional.</p>
    </footer>
  );
}
