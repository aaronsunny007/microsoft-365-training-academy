import clsx from "clsx";
import { Loader2 } from "lucide-react";
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router-dom";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";
const BASE = "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-200 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 select-none whitespace-nowrap";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-ivory hover:bg-brand-700",
  accent: "bg-terracotta-600 text-white hover:bg-terracotta-700",
  secondary: "bg-ivory text-ink border border-line-strong hover:border-ink hover:bg-white",
  ghost: "text-ink-soft hover:bg-stone/70 hover:text-ink",
  danger: "bg-bad text-white hover:bg-[#7e2f21]",
};
const SIZES: Record<Size, string> = { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-sm" };
export const buttonClass = (variant: Variant = "primary", size: Size = "md", extra?: string) => clsx(BASE, VARIANTS[variant], SIZES[size], extra);

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button type="button" {...rest} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, size, className)}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = "primary", size = "md", className, ...rest }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link {...rest} className={clsx(buttonClass(variant, size, className), "no-underline", variant === "primary" && "!text-ivory", variant === "secondary" && "!text-ink", (variant === "accent" || variant === "danger") && "!text-white")} />;
}

export function Card({ className, children, as: Tag = "div", ...rest }: { className?: string; children: ReactNode; as?: "div" | "section" | "article" } & React.HTMLAttributes<HTMLElement>) {
  return <Tag {...rest} className={clsx("rounded-xl border border-line bg-ivory shadow-card", className)}>{children}</Tag>;
}

const TONES = { neutral: "bg-stone text-ink-soft", brand: "bg-brand-100 text-brand-700", ok: "bg-ok-bg text-ok", warn: "bg-warn-bg text-warn", bad: "bg-bad-bg text-bad", accent: "bg-terracotta-100 text-terracotta-700" } as const;
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) {
  return <span className={clsx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>{children}</span>;
}

interface FieldProps { label: string; error?: string; hint?: string; className?: string }
function FieldShell({ label, error, hint, className, id, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-bad">{error}</p>}
    </div>
  );
}
const CONTROL = "block w-full rounded-lg border bg-white px-3.5 text-sm text-ink transition-colors placeholder:text-ink-muted/70 hover:border-ink-muted focus:border-brand-600 disabled:bg-stone/50";
const aria = (id: string, error?: string, hint?: string) => ({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-err` : hint ? `${id}-hint` : undefined });

export function TextField({ label, error, hint, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <FieldShell {...{ label, error, hint, className, id }}><input {...rest} {...aria(id, error, hint)} className={clsx(CONTROL, "h-10", error ? "border-bad" : "border-line-strong")} /></FieldShell>;
}
export function TextArea({ label, error, hint, className, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <FieldShell {...{ label, error, hint, className, id }}><textarea rows={4} {...rest} {...aria(id, error, hint)} className={clsx(CONTROL, "py-2", error ? "border-bad" : "border-line-strong")} /></FieldShell>;
}
export function SelectField({ label, error, hint, className, children, ...rest }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return <FieldShell {...{ label, error, hint, className, id }}><select {...rest} {...aria(id, error, hint)} className={clsx(CONTROL, "h-10", error ? "border-bad" : "border-line-strong")}>{children}</select></FieldShell>;
}
export function CheckField({ label, hint, className, ...rest }: { label: string; hint?: string; className?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={clsx("flex items-start gap-2", className)}>
      <input type="checkbox" id={id} {...rest} className="mt-1 size-4 rounded border-line-strong accent-[#526b91]" />
      <label htmlFor={id} className="text-sm"><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-ink-muted">{hint}</span>}</label>
    </div>
  );
}
