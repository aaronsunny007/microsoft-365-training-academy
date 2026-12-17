import clsx from "clsx";
import { BookOpen, ClipboardList, GraduationCap, LayoutDashboard, LibraryBig, LogOut, Menu, Settings, ShieldCheck, Tags, UserCircle, Users, X, BarChart3 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "@/hooks/useAuth";
import { Brand } from "@/components/Brand";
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

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5 px-3">
      {NAV[user.role].map((i) => (
        <NavLink key={i.to + i.label} to={i.to} end={i.end} onClick={onNavigate}
          className={({ isActive }) => clsx("group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors", isActive ? "bg-stone/70 text-ink" : "text-ink-soft hover:bg-stone/40 hover:text-ink")}>
          {({ isActive }) => <><span aria-hidden className={clsx("absolute -left-3 top-2 bottom-2 w-[3px] rounded-full bg-terracotta transition-opacity", isActive ? "opacity-100" : "opacity-0")} /><i.icon className={clsx("size-[18px]", isActive ? "text-terracotta-600" : "text-ink-muted group-hover:text-ink")} aria-hidden />{i.label}</>}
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
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a href="#main" className="skip-link">Skip to main content</a>
      <aside className="no-print hidden border-r border-line bg-ivory py-6 lg:block"><div className="sticky top-6"><div className="mb-8 px-6"><Brand to="/" /></div><p className="eyebrow mb-2 px-6 !text-ink-muted">Navigate</p><SideNav /></div></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button aria-label="Close menu" className="absolute inset-0 bg-navy-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="rise relative h-full w-72 max-w-[85vw] border-r border-line bg-ivory py-6">
            <div className="mb-6 flex items-center justify-between px-6"><Brand /><button aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-full p-2 text-ink hover:bg-stone"><X className="size-5" /></button></div>
            <SideNav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2">
            <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="rounded-full p-2.5 text-ink-soft hover:bg-stone lg:hidden"><Menu className="size-5" /></button>
            <span className="font-display text-base lg:hidden">M365 Academy</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right text-sm leading-tight sm:block"><p className="font-medium">{user.full_name}</p><p className="text-xs capitalize text-ink-muted">{user.role}</p></div>
            <span className="grid size-9 place-items-center rounded-full bg-sage-100 text-sm font-semibold text-sage-700 ring-1 ring-sage" aria-hidden>{user.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
            <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink-soft hover:bg-stone"><LogOut className="size-4" aria-hidden />Sign out</button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8 sm:px-8 lg:py-12">{children ?? <Outlet />}</main>
        <footer className="no-print border-t border-line px-6 py-5 text-xs text-ink-muted sm:px-8">Independent educational project. Not affiliated with or endorsed by Microsoft. All people and data are fictional.</footer>
      </div>
    </div>
  );
}

export { homeFor };
