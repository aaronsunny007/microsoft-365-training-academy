import clsx from "clsx";
import { Link } from "react-router-dom";

/** Wordmark: serif monogram plus name. Independent identity; deliberately not a Microsoft mark. */
export function Brand({ to = "/", tone = "ink", className }: { to?: string; tone?: "ink" | "light"; className?: string }) {
  return (
    <Link to={to} aria-label="M365 Training Academy, home" className={clsx("group inline-flex items-center gap-2.5 no-underline", className)}>
      <span aria-hidden className={clsx("relative grid size-9 place-items-center rounded-[10px] font-display text-xl italic leading-none", tone === "ink" ? "bg-ink text-ivory" : "bg-ivory text-ink")}>
        M<span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-terracotta transition-transform duration-300 group-hover:scale-125" />
      </span>
      <span className={clsx("font-display text-[17px] font-medium leading-none tracking-tight", tone === "ink" ? "text-ink" : "text-ivory")}>M365 Academy</span>
    </Link>
  );
}
