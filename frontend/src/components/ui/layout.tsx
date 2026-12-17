import clsx from "clsx";
import { ChevronRight } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";

export function useTitle(title: string) {
  useEffect(() => { document.title = `${title} · M365 Training Academy`; }, [title]);
}

export function PageHeader({ title, subtitle, actions, crumbs }: { title: string; subtitle?: ReactNode; actions?: ReactNode; crumbs?: { label: string; to?: string }[] }) {
  useTitle(title);
  return (
    <header className="mb-8 rise">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-2">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-muted">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                {c.to ? <Link to={c.to} className="hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h1 className="display-md">{title}</h1>{subtitle && <p className="lede mt-2 max-w-3xl">{subtitle}</p>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Tabs({ tabs, value, onChange, label }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={on} aria-controls={`panel-${t.id}`} tabIndex={on ? 0 : -1} onClick={() => onChange(t.id)}
            onKeyDown={(e) => {
              const i = tabs.findIndex((x) => x.id === value);
              if (e.key === "ArrowRight") onChange(tabs[(i + 1) % tabs.length].id);
              if (e.key === "ArrowLeft") onChange(tabs[(i - 1 + tabs.length) % tabs.length].id);
            }}
            className={clsx("-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors", on ? "border-terracotta-600 text-ink" : "border-transparent text-ink-soft hover:text-ink")}>
            {t.label}{t.count !== undefined && <span className="ml-1.5 rounded-full bg-stone px-1.5 text-xs">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
export const TabPanel = ({ id, value, children }: { id: string; value: string; children: ReactNode }) =>
  id === value ? <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`}>{children}</div> : null;

export function StatCard({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-ivory p-4 shadow-card">
      <div className="flex items-center justify-between text-sm text-ink-soft"><span>{label}</span>{icon && <span className="text-brand-600" aria-hidden>{icon}</span>}</div>
      <p className="mt-1 font-display text-3xl font-medium tracking-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function DataTable({ caption, columns, children, className }: { caption: string; columns: string[]; children: ReactNode; className?: string }) {
  return (
    <div className={clsx("relative overflow-x-auto rounded-xl border border-line bg-ivory shadow-card", className)}>
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line bg-stone/50 font-mono text-[11px] uppercase tracking-wider text-ink-muted"><tr>{columns.map((c) => <th key={c} scope="col" className="px-4 py-2.5 font-semibold">{c}</th>)}</tr></thead>
        <tbody className="divide-y divide-line [&_tr]:transition-colors [&_tr:hover]:bg-stone/30">{children}</tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
      <span className="text-ink-soft">Page {page} of {pages} · {total} results</span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-full border border-line-strong bg-ivory px-4 py-1.5 hover:border-ink disabled:opacity-50">Previous</button>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-full border border-line-strong bg-ivory px-4 py-1.5 hover:border-ink disabled:opacity-50">Next</button>
      </div>
    </nav>
  );
}
