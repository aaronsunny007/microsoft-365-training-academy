import clsx from "clsx";
import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

/** Fades content up once as it enters the viewport. Shows immediately when IntersectionObserver is unavailable; reduced motion is handled in CSS. */
export function Reveal({ as: Tag = "div", delay = 0, className, children }: { as?: ElementType; delay?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return <Tag ref={ref} style={delay ? { transitionDelay: `${delay}ms` } : undefined} className={clsx("reveal", seen && "is-in", className)}>{children}</Tag>;
}
