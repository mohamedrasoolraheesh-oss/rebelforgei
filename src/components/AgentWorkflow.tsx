import { Check } from "lucide-react";
import { AGENTS } from "@/lib/forge-data";
import { useForge } from "@/store/forge-store";

export function AgentWorkflow() {
  const { agents } = useForge();

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">AI Agents Workflow</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {AGENTS.map((def) => {
          const state = agents.find((a) => a.key === def.key)!;
          return (
            <div key={def.key} className="panel p-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid size-6 shrink-0 place-items-center rounded-md text-xs font-bold text-background"
                  style={{ backgroundColor: def.tone }}
                >
                  {def.index}
                </span>
                <p className="truncate text-sm font-semibold">{def.name}</p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="truncate text-xs text-muted-foreground">{def.activity}</p>
                {state.status === "done" ? (
                  <Check className="size-4 shrink-0 text-success" />
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {state.status === "running" ? `${Math.round(state.progress)}%` : "Pending"}
                  </span>
                )}
              </div>
              {state.status !== "done" && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${state.progress}%`, backgroundColor: def.tone }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
