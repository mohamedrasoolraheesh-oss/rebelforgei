import { createFileRoute } from "@tanstack/react-router";
import { Rocket } from "lucide-react";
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
        content: "Review completed builds and their target environments in ForgeAI.",
      },
      { property: "og:title", content: "Deployments — ForgeAI" },
      {
        property: "og:description",
        content: "Track which agent-built projects are ready to ship.",
      },
    ],
  }),
  component: DeploymentsPage,
});

function DeploymentsPage() {
  const { projects, runStatus, hydrated } = useForge();
  const [deployed, setDeployed] = useState<string[]>([]);
  const completed = projects.filter((p) => p.status === "completed");
  const latest = completed[0];
  const canDeploy = runStatus === "completed" || completed.length > 0;

  return (
    <AppShell title="Deployments">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Deployments</h2>
          <p className="text-sm text-muted-foreground">
            {completed.length} completed build(s) available
          </p>
        </div>
        <button
          type="button"
          disabled={!canDeploy}
          onClick={() => {
            if (!latest) {
              toast.error("No completed build to deploy");
              return;
            }
            if (deployed.includes(latest.id)) {
              toast.info(`${latest.name} is already marked deployed`);
              return;
            }
            setDeployed((prev) => [...prev, latest.id]);
            toast.success(`${latest.name} marked as deployed`, {
              description: "Hosting isn't connected — this records the release locally.",
            });
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Rocket className="size-4" /> Mark latest deployed
        </button>
      </div>

      <p className="panel mb-4 p-3 text-xs text-muted-foreground">
        No hosting provider is connected, so releases are recorded locally rather than pushed to a
        server.
      </p>

      {!hydrated ? (
        <div className="panel p-10 text-center text-sm text-muted-foreground">Loading builds…</div>
      ) : completed.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="font-semibold">Nothing to deploy yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Finish a build on the dashboard first.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {completed.map((p) => (
            <li key={p.id} className="panel p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="min-w-0 break-words font-semibold">{p.name}</h3>
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                  {deployed.includes(p.id) ? "deployed" : "ready"}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{p.stack}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {p.files} files · built {new Date(p.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
