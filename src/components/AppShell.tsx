import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Boxes,
  ChartNoAxesColumn,
  CircleHelp,
  Clock3,
  FileCode2,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelsTopLeft,
  Radar,
  Rocket,
  Settings,
  Sparkles,
  Sun,
  WandSparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { CREDITS_LIMIT, useForge } from "@/store/forge-store";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutGrid },
  { to: "/prototypes", label: "My Prototypes", icon: PanelsTopLeft },
  { to: "/prototypes/new", label: "Create Prototype", icon: WandSparkles },
  { to: "/assistant", label: "AI Assistant", icon: MessageSquare },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesColumn },
  { to: "/templates", label: "Templates", icon: Boxes },
  { to: "/activity", label: "Activity History", icon: Clock3 },
  { to: "/help", label: "Help & Support", icon: CircleHelp },
  { to: "/projects", label: "Projects", icon: Boxes },
  { to: "/agents", label: "Agent Monitor", icon: Radar },
  { to: "/files", label: "Code Explorer", icon: FileCode2 },
  { to: "/deployments", label: "Deployments", icon: Rocket },
  { to: "/chat", label: "AI Chat", icon: MessageSquare },
  { to: "/settings", label: "Settings", icon: Settings },
] as const satisfies readonly { to: string; label: string; icon: LucideIcon }[];

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { credits, projects, logs } = useForge();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const saved = window.localStorage.getItem("forgeai-theme");
    const next = saved === "light" ? "light" : "dark";
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next === "dark");
    setTheme(next);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next === "dark");
    window.localStorage.setItem("forgeai-theme", next);
    setTheme(next);
  };

  // Escape closes whichever overlay is open; click-outside closes the panels.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      setNotifOpen(false);
      setAccountOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (accountRef.current && !accountRef.current.contains(target)) setAccountOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const recent = logs.slice(-6).reverse();
  const email = user?.email ?? "";
  const label =
    (user?.user_metadata?.["display_name"] as string | undefined) ||
    email.split("@")[0] ||
    "Account";
  const initial = (label[0] ?? "F").toUpperCase();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign out", { description: error.message });
      return;
    }
    await navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-dvh bg-background lg:flex">
      <aside
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 border-b border-border px-5 py-5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary shadow-glow">
            <Sparkles className="size-5 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-none">ForgeAI</p>
            <p className="truncate text-xs text-muted-foreground">Agent build console</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="ml-auto rounded-lg p-2 text-muted-foreground hover:text-foreground lg:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3 scroll-slim">
          {NAV.map((item) => {
            const active = pathname === item.to || (
              item.to === "/prototypes" && pathname.startsWith("/prototypes/") && pathname !== "/prototypes/new"
            );
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">Usage</p>
          <Meter
            label="Projects"
            value={`${projects.length}`}
            pct={Math.min(100, projects.length * 5)}
          />
          <Meter
            label="AI Credits"
            value={`${credits.toLocaleString()} / ${(CREDITS_LIMIT / 1000).toFixed(0)}K`}
            pct={(credits / CREDITS_LIMIT) * 100}
          />
          <p className="mt-3 text-[11px] leading-4 text-muted-foreground">
            Usage is stored on your account.
          </p>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-background/70 lg:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-surface/90 px-4 py-3.5 backdrop-blur lg:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg border border-border p-2 text-muted-foreground lg:hidden"
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Menu className="size-4" />
          </button>
          <h1 className="min-w-0 truncate text-sm font-medium text-muted-foreground sm:text-base">
            {title}
          </h1>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="grid size-10 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg p-2 text-muted-foreground hover:text-foreground"
                aria-label={`Activity (${recent.length} recent events)`}
                aria-expanded={notifOpen}
              >
                <Bell className="size-5" />
                {recent.length > 0 && (
                  <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                    {recent.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-3 shadow-lg">
                  <p className="text-xs font-semibold">Recent activity</p>
                  {recent.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">No activity yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {recent.map((l) => (
                        <li key={l.id} className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">{l.agent}</span> ·{" "}
                          {l.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-label="Account menu"
                className="flex min-h-11 items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3 transition-colors hover:bg-secondary"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-warning text-sm font-bold text-background">
                  {initial}
                </span>
                <span className="hidden max-w-[10rem] text-left leading-tight sm:block">
                  <span className="block truncate text-sm font-semibold">{label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{email}</span>
                </span>
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card p-2 shadow-lg">
                  <p className="truncate px-2 py-1.5 text-xs text-muted-foreground">{email}</p>
                  <Link
                    to="/settings"
                    onClick={() => setAccountOpen(false)}
                    className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-secondary"
                  >
                    <Settings className="size-4" /> Settings
                  </Link>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-destructive hover:bg-secondary"
                  >
                    <LogOut className="size-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

function Meter({ label, value, pct }: { label: string; value: string; pct: number }) {
  return (
    <div className="mt-3">
      <div className="flex justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
        />
      </div>
    </div>
  );
}
