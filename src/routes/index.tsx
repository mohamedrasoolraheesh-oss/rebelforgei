import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  FileCode2,
  Radar,
  Rocket,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AGENTS, TOTAL_TASKS } from "@/lib/forge-data";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ForgeAI — 12 AI agents that build complete software" },
      {
        name: "description",
        content:
          "ForgeAI orchestrates 12 specialised AI agents that plan, architect, code, test and document a complete software project from one prompt.",
      },
      { property: "og:title", content: "ForgeAI — 12 AI agents that build complete software" },
      {
        property: "og:description",
        content:
          "Describe your idea and watch an agent pipeline plan, build, test and document it end to end.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Radar,
    title: "Live agent monitor",
    body: "Twelve agents with individual progress, activity and completion state — streamed as the run advances.",
  },
  {
    icon: Terminal,
    title: "Real build log",
    body: "Every start and completion event is written to your account, so a log survives a refresh.",
  },
  {
    icon: FileCode2,
    title: "Generated file tree",
    body: "Frontend, backend, database, docs and test artefacts, filterable per project.",
  },
  {
    icon: Boxes,
    title: "Project history",
    body: "Search and filter every run you've made, with status, stack, file count and credit spend.",
  },
  {
    icon: Rocket,
    title: "Release records",
    body: "Cut a versioned release for any completed build and keep the deployment history.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    body: "Row-level security scopes every project, file, log and release to your account only.",
  },
];

function Landing() {
  const { user, loading } = useAuth();
  const primaryTo = user ? "/dashboard" : "/auth";

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary shadow-glow">
            <Sparkles className="size-4 text-primary-foreground" />
          </span>
          <span className="font-bold">ForgeAI</span>
          <nav className="ml-auto flex items-center gap-2">
            {loading ? (
              <span className="text-sm text-muted-foreground">…</span>
            ) : user ? (
              <Link
                to="/dashboard"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
              >
                Open console <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
                >
                  Sign in
                </Link>
                <Link
                  to="/auth"
                  search={{ redirect: "/dashboard" }}
                  className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" /> {AGENTS.length} specialised build agents
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
            Turn one prompt into a whole software project
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            ForgeAI runs a pipeline of manager, planner, architecture, database, backend, frontend,
            testing, docs, deployment, review and security agents across {TOTAL_TASKS} tracked tasks
            — and keeps every artefact on your account.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={primaryTo}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow"
            >
              {user ? "Open your console" : "Start building free"} <ArrowRight className="size-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex min-h-12 items-center rounded-xl border border-border px-6 py-3 text-sm font-medium hover:bg-secondary"
            >
              How it works
            </a>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">What you get</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="panel p-5">
                <f.icon className="size-5 text-primary" aria-hidden />
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="panel flex flex-col items-center gap-4 p-8 text-center">
            <h2 className="text-2xl font-bold">Ready to run your first build?</h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Create an account and the pipeline is one prompt away. Agent execution is a simulated
              pipeline — the runs, files, logs, credits and releases it records are real and stored
              on your account.
            </p>
            <Link
              to={primaryTo}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow"
            >
              {user ? "Open your console" : "Create your workspace"}{" "}
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        ForgeAI — agent build console. Your projects stay private to your account.
      </footer>
    </div>
  );
}
