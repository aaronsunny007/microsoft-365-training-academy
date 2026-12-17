import clsx from "clsx";
import { BookOpen, ClipboardList, GraduationCap, LayoutDashboard, LibraryBig, LogOut, Menu, Settings, ShieldCheck, Tags, UserCircle, Users, X, BarChart3 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "@/hooks/useAuth";
import type { Role } from "@/lib/types";

type Item = { to: string; label: string; icon: typeof BookOpen; end?: boolean };
const NAV: Record<Role, Item[]> = {
  learner: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard }, { to: "/courses", label: "Course catalogue", icon: LibraryBig, end: true },
    { to: "/learning", label: "My learning", icon: GraduationCap }, { to: "/profile", label: "Profile", icon: UserCircle },
  ],
  trainer: [
    { to: "/trainer", label: "Dashboard", icon: BarChart3, end: true }, { to: "/trainer/courses", label: "My courses", icon: ClipboardList },
    { to: "/courses", label: "Course catalogue", icon: LibraryBig, end: true }, { to: "/profile", label: "Profile", icon: UserCircle },
  ],
  admin: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true }, { to: "/admin/users", label: "Users and roles", icon: Users }, { to: "/admin/courses", label: "Courses", icon: ClipboardList },
    { to: "/admin/categories", label: "Categories", icon: Tags }, { to: "/trainer", label: "Training analytics", icon: BarChart3, end: true }, { to: "/admin/audit", label: "Audit log", icon: ShieldCheck },
    { to: "/admin/settings", label: "Settings", icon: Settings }, { to: "/profile", label: "Profile", icon: UserCircle },
  ],
};

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-md bg-white/10 text-white" aria-hidden><GraduationCap className="size-5" /></span>
      <span className="text-sm font-semibold leading-tight text-white">M365 Training<br /><span className="font-normal text-white/70">Academy</span></span>
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5 px-3">
      {NAV[user.role].map((i) => (
        <NavLink key={i.to + i.label} to={i.to} end={i.end} onClick={onNavigate}
          className={({ isActive }) => clsx("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium no-underline transition-colors", isActive ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white")}>
          <i.icon className="size-[18px]" aria-hidden />{i.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children?: ReactNode }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const signOut = async () => { await logout(); nav("/login"); };
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <a href="#main" className="skip-link">Skip to main content</a>
      <aside className="no-print hidden bg-navy-900 py-5 lg:block"><div className="sticky top-5"><div className="mb-6 px-6"><Brand /></div><SideNav /></div></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button aria-label="Close menu" className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} />
          <div className="relative h-full w-72 max-w-[85vw] bg-navy-900 py-5">
            <div className="mb-6 flex items-center justify-between px-6"><Brand /><button aria-label="Close menu" onClick={() => setOpen(false)} className="text-white"><X className="size-5" /></button></div>
            <SideNav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="rounded-md p-2 text-ink-soft hover:bg-slate-100 lg:hidden"><Menu className="size-5" /></button>
            <span className="text-sm text-ink-muted lg:hidden">M365 Training Academy</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right text-sm leading-tight sm:block"><p className="font-medium">{user.full_name}</p><p className="text-xs capitalize text-ink-muted">{user.role}</p></div>
            <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700" aria-hidden>{user.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
            <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-ink-soft hover:bg-slate-100"><LogOut className="size-4" aria-hidden />Sign out</button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">{children ?? <Outlet />}</main>
        <footer className="no-print border-t border-line px-6 py-4 text-xs text-ink-muted">Independent educational project. Not affiliated with or endorsed by Microsoft. All people and data are fictional.</footer>
      </div>
    </div>
  );
}

export { homeFor };
