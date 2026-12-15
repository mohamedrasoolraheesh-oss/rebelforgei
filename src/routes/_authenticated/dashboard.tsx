import { createFileRoute } from "@tanstack/react-router";
import { Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { AgentWorkflow } from "@/components/AgentWorkflow";
import { LiveOutput } from "@/components/LiveOutput";
import { GeneratedFiles } from "@/components/GeneratedFiles";
import { ProjectPreview } from "@/components/ProjectPreview";
import { PrototypeOverview } from "@/components/PrototypeOverview";
import { TEMPLATES, TOTAL_TASKS } from "@/lib/forge-data";
import { CREDITS_PER_RUN, useForge } from "@/store/forge-store";

export const Route = createFileRoute("/_authenticated/dashboard")({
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

const MAX_PROMPT = 2000;

function Dashboard() {
  const { start, runStatus, togglePause, reset, stats, prompt, hydrated, credits, settings } =
    useForge();
  const [draft, setDraft] = useState(TEMPLATES[0]?.prompt ?? "");
  const [touched, setTouched] = useState(false);

  // Restore the prompt of a run recovered from a previous session, unless the
  // user has already started typing.
  useEffect(() => {
    if (hydrated && prompt && !touched) setDraft(prompt);
  }, [hydrated, prompt, touched]);

  const running = runStatus === "running";
  const insufficient = credits < CREDITS_PER_RUN;
  const tooShort = draft.trim().length < 10;

  const [submitting, setSubmitting] = useState(false);

  const generate = async () => {
    setSubmitting(true);
    const result = await start(draft);
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Agents dispatched", { description: `Stack: ${settings.stack}` });
  };

  return (
    <AppShell title="Build complete software with AI agents">
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <PrototypeOverview />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">New Project</h2>
              <p className="text-sm text-muted-foreground">
                Describe your idea and the agent pipeline will run it end to end
              </p>
            </div>
            {runStatus !== "idle" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  disabled={runStatus === "completed"}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {runStatus === "paused" ? (
                    <Play className="size-4" />
                  ) : (
                    <Pause className="size-4" />
                  )}
                  {runStatus === "paused" ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void reset().then(() => toast.success("Run cleared"));
                  }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary"
                >
                  <RotateCcw className="size-4" /> Reset
                </button>
              </div>
            )}
          </div>

          <form
            className="panel p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void generate();
            }}
          >
            <label htmlFor="project-prompt" className="text-sm font-medium text-muted-foreground">
              Describe your project
            </label>
            <div className="mt-3 rounded-xl border border-border bg-surface p-3 focus-within:ring-2 focus-within:ring-ring">
              <textarea
                id="project-prompt"
                value={draft}
                maxLength={MAX_PROMPT}
                onChange={(e) => {
                  setTouched(true);
                  setDraft(e.target.value);
                }}
                rows={3}
                placeholder="Build a food delivery app with customer, restaurant and delivery panels…"
                className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {draft.trim().length}/{MAX_PROMPT} characters · {CREDITS_PER_RUN.toLocaleString()}{" "}
                  credits per run
                </p>
                <button
                  type="submit"
                  disabled={!hydrated || running || submitting || tooShort || insufficient}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="size-4" />
                  {submitting ? "Starting…" : running ? "Building…" : "Generate"}
                </button>
              </div>
            </div>
            {insufficient ? (
              <p className="mt-2 text-xs text-destructive">
                Not enough credits for a full run ({credits.toLocaleString()} left).
              </p>
            ) : tooShort ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Add at least 10 characters to start a run.
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  type="button"
                  onClick={() => {
                    setTouched(true);
                    setDraft(t.prompt);
                  }}
                  className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {t.title}
                </button>
              ))}
            </div>
          </form>

          <AgentWorkflow />
          <LiveOutput />

          <section
            aria-label="Task statistics"
            className="panel grid grid-cols-2 divide-border sm:grid-cols-5 sm:divide-x"
          >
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
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Overall build progress"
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
