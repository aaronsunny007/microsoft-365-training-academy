import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Brand } from "@/components/Brand";
import { LinkButton } from "@/components/ui/primitives";

const LINKS = [["Courses", "#courses"], ["How it works", "#how"], ["Excel Learning Lab", "#lab"], ["About the academy", "#about"]] as const;

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [raised, setRaised] = useState(false);
  useEffect(() => {
    const on = () => setRaised(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  return (
    <header className={`sticky top-0 z-40 border-b transition-colors duration-300 ${raised || open ? "border-line bg-surface/95 backdrop-blur" : "border-transparent bg-surface/0"}`}>
      <div className="container-ed flex h-[72px] items-center justify-between gap-6">
        <Brand />
        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {LINKS.map(([l, h]) => <a key={h} href={h} className="text-sm font-medium text-ink-soft no-underline transition-colors hover:text-ink">{l}</a>)}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <LinkButton to="/login" variant="ghost">Sign in</LinkButton>
          <LinkButton to="/login">Start learning</LinkButton>
        </div>
        <button className="grid size-11 place-items-center rounded-full text-ink hover:bg-stone lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="rise container-ed border-t border-line pb-6 pt-3 lg:hidden">
          <ul>{LINKS.map(([l, h]) => <li key={h} className="border-b border-line"><a href={h} onClick={() => setOpen(false)} className="flex min-h-12 items-center font-display text-2xl text-ink no-underline">{l}</a></li>)}</ul>
          <div className="mt-5 flex flex-col gap-3"><LinkButton to="/login">Start learning</LinkButton><LinkButton to="/login" variant="secondary">Sign in</LinkButton></div>
        </nav>
      )}
    </header>
  );
}
