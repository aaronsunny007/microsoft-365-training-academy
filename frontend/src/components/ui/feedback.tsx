import clsx from "clsx";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./primitives";

// ---------- toasts ----------
type Toast = { id: number; kind: "success" | "error"; message: string };
const ToastCtx = createContext<{ success: (m: string) => void; error: (m: string) => void }>({ success: () => {}, error: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 8000 : 4500);
  }, []);
  const api = useRef({ success: (m: string) => push("success", m), error: (m: string) => push("error", m) }).current;
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="no-print fixed bottom-4 right-4 z-50 flex w-[min(92vw,380px)] flex-col gap-2" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={clsx("rise flex items-start gap-3 rounded-xl border bg-ivory p-3.5 shadow-pop", t.kind === "error" ? "border-bad/40" : "border-ok/40")}>
            {t.kind === "error" ? <XCircle className="mt-0.5 size-5 shrink-0 text-bad" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />}
            <p className="flex-1 text-sm">{t.message}</p>
            <button aria-label="Dismiss notification" className="text-ink-muted hover:text-ink" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- dialogs (native <dialog>: focus trap and Escape come from the browser) ----------
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="modal-title"
      className={clsx("m-auto w-[min(94vw,var(--w))] rounded-2xl border border-line bg-ivory p-0 shadow-pop backdrop:bg-navy-950/55 backdrop:backdrop-blur-[2px]", wide ? "[--w:720px]" : "[--w:480px]")}>
      {open && (
        <div className="p-6">
          <div className="mb-3 flex items-start justify-between gap-4">
            <h2 id="modal-title" className="text-xl">{title}</h2>
            <button aria-label="Close dialog" onClick={onClose} className="rounded-full p-1.5 text-ink-muted hover:bg-stone"><X className="size-5" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger, loading, onConfirm, onCancel }: { open: boolean; title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="text-sm text-ink-soft">{message}</div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

// ---------- states ----------
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("animate-pulse rounded-lg bg-stone/80", className)} />;
}
export function PageSkeleton() {
  return <div role="status" aria-label="Loading" className="space-y-4"><Skeleton className="h-8 w-64" /><div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div><Skeleton className="h-64" /></div>;
}
export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-ivory/60 px-6 py-14 text-center">
      {icon && <div className="mb-4 rounded-full bg-terracotta-100 p-3.5 text-terracotta-700" aria-hidden>{icon}</div>}
      <h3 className="text-xl">{title}</h3>
      {children && <p className="mt-1 max-w-md text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
const ALERTS = {
  info: { icon: Info, cls: "border-brand-200 bg-brand-50 text-ink" }, success: { icon: CheckCircle2, cls: "border-ok/30 bg-ok-bg text-ok" },
  warning: { icon: AlertTriangle, cls: "border-warn/30 bg-warn-bg text-warn" }, error: { icon: XCircle, cls: "border-bad/30 bg-bad-bg text-bad" },
};
export function Alert({ kind = "info", title, children, className }: { kind?: keyof typeof ALERTS; title?: string; children?: ReactNode; className?: string }) {
  const { icon: Icon, cls } = ALERTS[kind];
  return (
    <div role={kind === "error" ? "alert" : "note"} className={clsx("flex gap-3 rounded-xl border p-3.5 text-sm", cls, className)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>{title && <p className="font-semibold">{title}</p>}{children && <div className={title ? "mt-0.5" : ""}>{children}</div>}</div>
    </div>
  );
}
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <Alert kind="error" title="We could not load this">{error instanceof Error ? error.message : "Please try again."}{retry && <div className="mt-2"><Button size="sm" variant="secondary" onClick={retry}>Try again</Button></div>}</Alert>;
}

export function ProgressBar({ value, label, className, tone = "brand" }: { value: number; label: string; className?: string; tone?: "brand" | "ok" }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={clsx("h-2 w-full overflow-hidden rounded-full bg-stone", className)} role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className={clsx("h-full rounded-full transition-[width] duration-700 ease-out", tone === "ok" ? "bg-sage-700" : "bg-brand-600")} style={{ width: `${v}%` }} />
    </div>
  );
}
