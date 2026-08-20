import { createFileRoute } from "@tanstack/react-router";
import { Image, Link2, Paperclip, Pause, Play, RotateCcw, Sparkles, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { AgentWorkflow } from "@/components/AgentWorkflow";
import { LiveOutput } from "@/components/LiveOutput";
import { GeneratedFiles } from "@/components/GeneratedFiles";
import { ProjectPreview } from "@/components/ProjectPreview";
import { TEMPLATES, TOTAL_TASKS } from "@/lib/forge-data";
import { useForge } from "@/store/forge-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ForgeAI — Build complete software with AI agents" },
      {
        name: "description",
        content:
          "ForgeAI orchestrates 12 specialised AI agents that plan, design, code, test and deploy complete software projects from a single prompt.",
      },
      { property: "og:title", content: "ForgeAI — Build complete software with AI agents" },
      {
        property: "og:description",
        content: "Describe your idea and watch 12 AI agents build the whole project end to end.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { start, runStatus, togglePause, reset, stats } = useForge();
  const [draft, setDraft] = useState(TEMPLATES[0]?.prompt ?? "");

  const generate = () => {
    if (!draft.trim()) {
      toast.error("Describe your project first");
      return;
    }
    start(draft);
    toast.success("Agents dispatched — build started");
  };

  return (
    <AppShell title="Build complete software with AI agents">
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">New Project</h2>
              <p className="text-sm text-muted-foreground">
                Describe your idea and AI agents will build it for you
              </p>
            </div>
            <div className="flex gap-2">
              {runStatus !== "idle" && (
                <>
                  <button
                    onClick={togglePause}
                    disabled={runStatus === "completed"}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-40"
                  >
                    {runStatus === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
                    {runStatus === "paused" ? "Resume" : "Pause"}
                  </button>
                  <button
                    onClick={reset}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary"
                  >
                    <RotateCcw className="size-4" /> Reset
                  </button>
                </>
              )}
              <button
                onClick={generate}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
              >
                <Plus className="size-4" /> New Project
              </button>
            </div>
          </div>

          <section className="panel p-4">
            <p className="text-sm font-medium text-muted-foreground">Describe your project…</p>
            <div className="mt-3 rounded-xl border border-border bg-surface p-3">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                placeholder="Build a food delivery app with customer, restaurant and delivery panels…"
                className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <div className="mt-3 flex items-center justify-between">
                <div className="flex gap-3 text-muted-foreground">
                  <Paperclip className="size-4" />
                  <Link2 className="size-4" />
                  <Image className="size-4" />
                </div>
                <button
                  onClick={generate}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
                >
                  <Sparkles className="size-4" /> Generate
                </button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  onClick={() => setDraft(t.prompt)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {t.title}
                </button>
              ))}
            </div>
          </section>

          <AgentWorkflow />
          <LiveOutput />

          <section className="panel grid grid-cols-2 divide-border sm:grid-cols-5 sm:divide-x">
            <Stat label="Total Tasks" value={TOTAL_TASKS} />
            <Stat label="Completed" value={stats.completed} tone="text-success" />
            <Stat label="In Progress" value={stats.running} tone="text-warning" />
            <Stat label="Pending" value={stats.pending} />
            <div className="col-span-2 flex items-center gap-3 p-4 sm:col-span-1">
              <ProgressRing value={stats.progress} />
              <p className="text-xs text-muted-foreground">Overall Progress</p>
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <ProjectPreview />
          <GeneratedFiles limit={7} />
          <section className="panel p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">GitHub Integration</h2>
              <button
                onClick={() => toast.success("Repository connected")}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
              >
                Connect
              </button>
            </div>
            <p className="mt-3 text-sm font-medium">forgeai/generated-app</p>
            <p className="text-xs text-muted-foreground">AI generated project repository</p>
            <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
              <span>main</span>
              <span>0 stars</span>
              <span>Updated just now</span>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

function ProgressRing({ value }: { value: number }) {
  return (
    <div
      className="grid size-14 shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(var(--color-primary) ${value * 3.6}deg, var(--color-secondary) 0deg)`,
      }}
    >
      <span className="grid size-11 place-items-center rounded-full bg-card text-xs font-bold">
        {value}%
      </span>
    </div>
  );
}
