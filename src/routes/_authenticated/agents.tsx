import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { AgentWorkflow } from "@/components/AgentWorkflow";
import { LiveOutput } from "@/components/LiveOutput";
import { useForge } from "@/store/forge-store";

export const Route = createFileRoute("/_authenticated/agents")({
  head: () => ({
    meta: [
      { title: "Agent Monitor — ForgeAI" },
      {
        name: "description",
        content: "Live status, progress and logs for all twelve ForgeAI build agents.",
      },
      { property: "og:title", content: "Agent Monitor — ForgeAI" },
      { property: "og:description", content: "Watch every AI agent's progress in real time." },
    ],
  }),
  component: AgentsPage,
});

function AgentsPage() {
  const { runStatus, stats } = useForge();

  return (
    <AppShell title="Agent Monitor">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Agent Monitor</h2>
          <p className="text-sm text-muted-foreground">
            Run status: <span className="text-foreground">{runStatus}</span> · {stats.progress}%
            complete
          </p>
        </div>
      </div>
      <div className="space-y-6">
        <AgentWorkflow />
        <LiveOutput />
      </div>
    </AppShell>
  );
}
