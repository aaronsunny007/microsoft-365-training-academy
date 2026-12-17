import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Brand } from "@/components/Brand";
import { Alert } from "@/components/ui/feedback";
import { useTitle } from "@/components/ui/layout";
import { Button, TextField } from "@/components/ui/primitives";
import { homeFor, useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").refine((v) => v.includes("@"), "Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
type Form = z.infer<typeof loginSchema>;

const DEMOS = [["Learner", "learner@academy.test"], ["Trainer", "trainer@academy.test"], ["Administrator", "admin@academy.test"]];

export function LoginPage() {
  useTitle("Sign in");
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [error, setError] = useState("");
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(loginSchema) });
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  const onSubmit = handleSubmit(async (v) => {
    setError("");
    try {
      const u = await login(v.email, v.password);
      nav(loc.state?.from && loc.state.from !== "/login" ? loc.state.from : homeFor(u.role), { replace: true });
    } catch (e) { setError(e instanceof ApiError ? e.message : "Sign-in failed. Please try again."); }
  });
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="paper relative hidden overflow-hidden bg-ink p-12 text-ivory lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -right-16 top-24 size-72 rounded-full bg-terracotta/90" />
        <div aria-hidden className="absolute -left-10 bottom-32 size-48 rounded-full bg-brand-600/80" />
        <div aria-hidden className="absolute bottom-24 right-24 size-12 rounded-full bg-mustard" />
        <Brand tone="light" className="relative" />
        <div className="relative"><h2 className="display-lg max-w-md !text-ivory">Practical skills, <em className="!text-mustard">measurable</em> progress.</h2><p className="mt-5 max-w-md text-lg text-ivory/80">Learn Microsoft 365 apps through guided lessons, hands-on exercises and assessments with instant feedback.</p></div>
        <p className="relative text-xs text-ivory/70">Independent educational project. Not affiliated with Microsoft.</p>
      </aside>
      <main id="main" className="flex items-center justify-center p-6 sm:p-10">
        <div className="rise w-full max-w-sm">
          <Brand className="mb-10 lg:hidden" />
          <p className="eyebrow">Welcome back</p>
          <h1 className="display-md mt-2">Sign in</h1>
          <p className="mt-2 text-sm text-ink-soft">Use the account provided by your administrator.</p>
          <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4" aria-label="Sign in form">
            {error && <Alert kind="error">{error}</Alert>}
            <TextField label="Email address" type="email" autoComplete="username" error={errors.email?.message} {...register("email")} />
            <TextField label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
            <Button type="submit" loading={isSubmitting} className="w-full">Sign in</Button>
          </form>
          {import.meta.env.DEV && (
            <div className="mt-8 rounded-xl border border-dashed border-line-strong p-3 text-sm">
              <p className="font-medium">Development demo accounts</p>
              <p className="text-xs text-ink-muted">Fictional users. The password is the DEMO_PASSWORD in backend/.env.</p>
              <div className="mt-2 flex flex-wrap gap-2">{DEMOS.map(([l, e]) => <button key={e} type="button" className="rounded-full border border-line-strong px-3 py-1 text-xs hover:bg-stone/50" onClick={() => setValue("email", e)}>{l}</button>)}</div>
            </div>
          )}
          <p className="mt-8 text-sm"><Link to="/">← Back to the academy</Link></p>
        </div>
      </main>
    </div>
  );
}
