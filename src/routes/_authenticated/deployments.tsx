import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy, ExternalLink, Rocket } from "lucide-react";
import { SiteData } from "@/components/SiteData";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useForge } from "@/store/forge-store";

export const Route = createFileRoute("/_authenticated/deployments")({
  head: () => ({
    meta: [
      { title: "Deployments — ForgeAI" },
      {
        name: "description",
        content: "Cut versioned releases for completed ForgeAI builds and review release history.",
      },
      { property: "og:title", content: "Deployments — ForgeAI" },
      {
        property: "og:description",
        content: "Track which agent-built projects have been released.",
      },
    ],
  }),
  component: DeploymentsPage,
});

function DeploymentsPage() {
  const { projects, deployments, deploy, hydrated } = useForge();
  const [busy, setBusy] = useState<string | null>(null);
  const completed = projects.filter((p) => p.status === "completed");

  const release = async (projectId: string, name: string) => {
    setBusy(projectId);
    const result = await deploy(projectId);
    setBusy(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`${name} released`, { description: "Your site is now live at its public link." });
  };

  return (
    <AppShell title="Deployments">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Deployments</h2>
        <p className="text-sm text-muted-foreground">
          {completed.length} completed build(s) · {deployments.length} release(s) recorded
        </p>
      </div>

      {!hydrated ? (
        <div className="panel p-10 text-center text-sm text-muted-foreground">Loading builds…</div>
      ) : completed.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="font-semibold">Nothing to release yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Finish a build first.</p>
          <Link
            to="/dashboard"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
          >
            Go to dashboard
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section>
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Completed builds</h3>
            <ul className="space-y-3">
              {completed.map((p) => {
                const releases = deployments.filter((d) => d.projectId === p.id);
                return (
                  <li key={p.id} className="panel p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="min-w-0 break-words font-semibold">{p.name}</h4>
                      <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                        {releases.length ? `${releases.length} release(s)` : "not released"}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{p.stack}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.files} files · {p.creditsUsed.toLocaleString()} credits · built{" "}
                      {new Date(p.createdAt).toLocaleString()}
                    </p>
                    {releases.some((d) => d.status === "live") && (
                      <LiveLink projectId={p.id} />
                    )}
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => void release(p.id, p.name)}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60"
                    >
                      <Rocket className="size-4" />
                      {busy === p.id
                        ? "Releasing…"
                        : releases.length
                          ? "Cut new release"
                          : "Release"}
                    </button>
                    {releases.some((d) => d.status === "live") && <SiteData projectId={p.id} />}
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Release history</h3>
            {deployments.length === 0 ? (
              <div className="panel p-8 text-center text-sm text-muted-foreground">
                No releases recorded yet.
              </div>
            ) : (
              <ul className="panel divide-y divide-border">
                {deployments.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 p-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary">
                      <Rocket className="size-4 text-primary" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {d.projectName} · {d.version}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {d.environment} · {new Date(d.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="ml-auto shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs text-success">
                      {d.status === "live" ? "live" : "rolled back"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}

function LiveLink({ projectId }: { projectId: string }) {
  const url =
    typeof window === "undefined" ? "" : `${window.location.origin}/api/public/sites/${projectId}`;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-2">
      <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden />
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="min-w-0 flex-1 truncate text-xs text-primary hover:underline"
      >
        {url}
      </a>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(url).then(() => toast.success("Link copied"));
        }}
        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-secondary"
      >
        <Copy className="size-3.5" /> Copy
      </button>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-secondary"
      >
        <ExternalLink className="size-3.5" /> Open
      </a>
    </div>
  );
}
