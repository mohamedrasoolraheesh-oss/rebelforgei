import { createFileRoute } from "@tanstack/react-router";
import { Rocket } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useForge } from "@/store/forge-store";

export const Route = createFileRoute("/deployments")({
  head: () => ({
    meta: [
      { title: "Deployments — ForgeAI" },
      { name: "description", content: "Deploy generated projects and review environment build history." },
      { property: "og:title", content: "Deployments — ForgeAI" },
      { property: "og:description", content: "Ship agent-built projects to preview and production." },
    ],
  }),
  component: DeploymentsPage,
});

function DeploymentsPage() {
  const { projects, runStatus } = useForge();

  return (
    <AppShell title="Deployments">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Deployments</h2>
          <p className="text-sm text-muted-foreground">Environments for your generated projects</p>
        </div>
        <button
          onClick={() =>
            runStatus === "completed"
              ? toast.success("Deployment queued to production")
              : toast.error("Finish a build before deploying")
          }
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
        >
          <Rocket className="size-4" /> Deploy latest
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {["Preview", "Production"].map((env) => (
          <section key={env} className="panel p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{env}</h3>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                {env === "Preview" ? "auto-deploy" : "manual"}
              </span>
            </div>
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              {env === "Preview" ? "forgeai-preview.app" : "forgeai-prod.app"}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {projects.length
                ? `${projects.length} build(s) available · latest: ${projects[0]?.name ?? "—"}`
                : "No builds yet"}
            </p>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
