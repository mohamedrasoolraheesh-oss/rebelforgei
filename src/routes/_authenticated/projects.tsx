import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FolderOpen, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useForge, type ProjectStatus } from "@/store/forge-store";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({
    meta: [
      { title: "Projects — ForgeAI" },
      {
        name: "description",
        content: "Every project your ForgeAI agents have built, with status and file counts.",
      },
      { property: "og:title", content: "Projects — ForgeAI" },
      {
        property: "og:description",
        content: "Track every AI-generated project build in one place.",
      },
    ],
  }),
  component: ProjectsPage,
});

const FILTERS: ("all" | ProjectStatus)[] = ["all", "building", "completed", "interrupted"];

const STATUS_TONE: Record<ProjectStatus, string> = {
  building: "text-warning",
  completed: "text-success",
  interrupted: "text-destructive",
};

function ProjectsPage() {
  const { projects, deleteProject, openProject, hydrated } = useForge();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ProjectStatus>("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (status === "all" || p.status === status) &&
        (!q || p.name.toLowerCase().includes(q) || p.prompt.toLowerCase().includes(q)),
    );
  }, [projects, query, status]);

  return (
    <AppShell title="Projects">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Projects</h2>
        <p className="text-sm text-muted-foreground">
          {projects.length} project(s) on your account
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label htmlFor="project-search" className="sr-only">
          Search projects
        </label>
        <input
          id="project-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name or prompt…"
          className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring sm:w-64"
        />
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatus(f)}
              aria-pressed={status === f}
              className={
                status === f
                  ? "rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground"
                  : "rounded-md bg-secondary px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              }
            >
              {f}
            </button>
          ))}
        </div>
        {(query || status !== "all") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
            className="rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-secondary"
          >
            Clear filters
          </button>
        )}
      </div>

      {!hydrated ? (
        <div className="panel p-10 text-center text-sm text-muted-foreground">
          Loading projects…
        </div>
      ) : projects.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="font-semibold">No projects yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Start your first build from the dashboard.
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
          >
            Go to dashboard
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <div className="panel p-10 text-center text-sm text-muted-foreground">
          No projects match these filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((p) => (
            <article key={p.id} className="panel flex flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 break-words font-semibold">{p.name}</h3>
                <span
                  className={`shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs ${STATUS_TONE[p.status]}`}
                >
                  {p.status}
                </span>
              </div>
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.prompt}</p>
              {p.stack && <p className="mt-2 text-xs text-muted-foreground">Stack: {p.stack}</p>}
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => {
                    void openProject(p.id).then((r) => {
                      if (r.ok) void navigate({ to: "/files" });
                      else toast.error(r.error);
                    });
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-secondary px-2 py-1.5 font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <FolderOpen className="size-3.5" /> Open
                </button>
                <span>{p.files} files</span>
                <span className="truncate">{new Date(p.createdAt).toLocaleString()}</span>
                <button
                  type="button"
                  onClick={() => {
                    void deleteProject(p.id).then((r) => {
                      if (r.ok) toast.success("Project deleted");
                      else toast.error(r.error);
                    });
                  }}
                  aria-label={`Delete ${p.name}`}
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
