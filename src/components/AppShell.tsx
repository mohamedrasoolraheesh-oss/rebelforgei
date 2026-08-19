import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Boxes,
  ChevronDown,
  FileCode2,
  Github,
  LayoutGrid,
  MessageSquare,
  Radar,
  Rocket,
  Settings,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useForge } from "@/store/forge-store";
import { cn } from "@/lib/utils";

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/", label: "Dashboard", icon: LayoutGrid },
  { to: "/projects", label: "Projects", icon: Boxes },
  { to: "/agents", label: "Agent Monitor", icon: Radar },
  { to: "/files", label: "Code Explorer", icon: FileCode2 },
  { to: "/deployments", label: "Deployments", icon: Rocket },
  { to: "/chat", label: "AI Chat", icon: MessageSquare },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { credits, projects } = useForge();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen bg-background lg:flex">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 border-b border-border px-5 py-5">
          <div className="grid size-10 place-items-center rounded-xl bg-primary shadow-glow">
            <Sparkles className="size-5 text-primary-foreground" />
          </div>
          <div>
            <p className="text-lg font-bold leading-none">ForgeAI</p>
            <p className="text-xs text-muted-foreground">AI Software Company</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3 scroll-slim">
          {NAV.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Usage</p>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              Pro Plan
            </span>
          </div>
          <Meter label="Projects" value={`${projects.length} / 20`} pct={(projects.length / 20) * 100} />
          <Meter
            label="AI Credits"
            value={`${credits.toLocaleString()} / 100K`}
            pct={(credits / 100000) * 100}
          />
          <Meter label="Storage" value="12.4 GB / 50 GB" pct={24.8} />
        </div>
      </aside>

      {open && (
        <button
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-background/70 lg:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-border bg-surface/90 px-4 py-3.5 backdrop-blur lg:px-6">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg border border-border p-2 text-muted-foreground lg:hidden"
            aria-label="Open menu"
          >
            <LayoutGrid className="size-4" />
          </button>
          <h1 className="truncate text-sm font-medium text-muted-foreground sm:text-base">{title}</h1>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary sm:flex"
            >
              <Github className="size-4" /> Star on GitHub
            </a>
            <button className="relative rounded-lg p-2 text-muted-foreground hover:text-foreground" aria-label="Notifications">
              <Bell className="size-5" />
              <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                3
              </span>
            </button>
            <div className="flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3">
              <span className="grid size-8 place-items-center rounded-full bg-warning text-sm font-bold text-background">
                A
              </span>
              <div className="hidden text-left leading-tight sm:block">
                <p className="text-sm font-semibold">Aman Verma</p>
                <p className="text-xs text-muted-foreground">Pro Plan</p>
              </div>
              <ChevronDown className="size-4 text-muted-foreground" />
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
      <div className="flex justify-between text-xs">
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

export function StarBadge() {
  return <Star className="size-4" />;
}
