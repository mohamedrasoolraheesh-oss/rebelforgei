import { Link } from "@tanstack/react-router";
import { ArrowRight, Bot, Clock3, Layers3, Plus, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useForge } from "@/store/forge-store";
import { usePrototypes } from "@/store/prototype-store";

export function PrototypeOverview() {
  const { prototypes, loading, error } = usePrototypes();
  const { projects } = useForge();
  const recent = prototypes.slice(0, 3);
  const active = prototypes.filter((prototype) => prototype.status === "active").length;
  const recentlyUpdated = prototypes.filter(
    (prototype) => Date.now() - new Date(prototype.updated_at).getTime() < 7 * 86_400_000,
  ).length;

  return (
    <section className="panel mb-6 overflow-hidden" aria-labelledby="workspace-overview-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div>
          <p className="text-xs font-semibold uppercase text-primary">Prototype workspace</p>
          <h2 id="workspace-overview-title" className="mt-1 text-lg font-semibold">Your saved work, at a glance</h2>
        </div>
        <Button asChild>
          <Link to="/prototypes/new"><Plus /> Create New Prototype</Link>
        </Button>
      </div>
      {error ? (
        <p role="alert" className="p-4 text-sm text-destructive">Prototype overview could not load: {error}</p>
      ) : loading ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">Loading your workspace…</p>
      ) : (
        <>
          <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
            <OverviewMetric icon={Layers3} label="Total prototypes" value={prototypes.length} />
            <OverviewMetric icon={Bot} label="Active prototypes" value={active} />
            <OverviewMetric icon={Clock3} label="Updated this week" value={recentlyUpdated} />
            <OverviewMetric icon={Rocket} label="Website projects" value={projects.length} />
          </div>
          <div className="grid gap-4 border-t border-border p-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Recent prototypes</p>
              {recent.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {recent.map((prototype) => (
                    <Link
                      key={prototype.id}
                      to="/prototypes/$prototypeId"
                      params={{ prototypeId: prototype.id }}
                      className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-md border border-border px-3 text-sm hover:bg-secondary"
                    >
                      <span className="truncate">{prototype.prototype_name}</span>
                      {prototype.is_demo && <span className="shrink-0 text-[10px] text-warning">SAMPLE</span>}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No prototypes yet. Create one to start a saved workspace.</p>
              )}
            </div>
            <Button asChild variant="outline"><Link to="/prototypes">View all prototypes <ArrowRight /></Link></Button>
          </div>
        </>
      )}
    </section>
  );
}

function OverviewMetric({ icon: Icon, label, value }: { icon: typeof Bot; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary"><Icon className="size-4" /></span>
      <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold tabular-nums">{value}</p></div>
    </div>
  );
}