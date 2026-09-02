import { PlayCircle, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForge } from "@/store/forge-store";

export function ProjectPreview() {
  const { projectName, runStatus } = useForge();
  const ready = runStatus === "completed";
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <section className="panel overflow-hidden">
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full screen project preview"
          className="fixed inset-0 z-50 flex flex-col bg-background/95 p-4 backdrop-blur"
        >
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 pb-3">
            <p className="truncate text-sm font-semibold">
              {projectName || "preview"} · full screen preview
            </p>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close preview"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary"
            >
              <X className="size-4" /> Close
            </button>
          </div>
          <div className="mx-auto w-full max-w-5xl flex-1 overflow-auto rounded-xl border border-border bg-surface">
            <Mockup projectName={projectName} runStatus={runStatus} ready={ready} large />
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 border-b border-border p-4">
        <h2 className="text-sm font-semibold">Project Preview</h2>
        <button
          type="button"
          disabled={!ready}
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlayCircle className="size-4" /> Live Preview
        </button>
      </div>

      <div className="m-4 overflow-hidden rounded-xl border border-border bg-surface">
        <Mockup projectName={projectName} runStatus={runStatus} ready={ready} />
      </div>
    </section>
  );
}

function Mockup({
  projectName,
  runStatus,
  ready,
  large = false,
}: {
  projectName: string;
  runStatus: string;
  ready: boolean;
  large?: boolean;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="truncate text-sm font-bold">{projectName || "preview"}</p>
        <div className="hidden gap-3 text-[11px] text-muted-foreground sm:flex">
          <span>Home</span>
          <span>Features</span>
          <span>Pricing</span>
          <span>Account</span>
        </div>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-[1.2fr_1fr] sm:items-center">
        <div className="min-w-0">
          <p
            className={
              large
                ? "text-3xl font-extrabold leading-tight sm:text-5xl"
                : "text-xl font-extrabold leading-tight sm:text-2xl"
            }
          >
            Ship your product,
            <br /> built by agents
          </p>
          <p className={`mt-2 text-muted-foreground ${large ? "text-sm" : "text-xs"}`}>
            {runStatus === "idle"
              ? "Describe an idea to see a generated preview here."
              : ready
                ? "Mockup of the generated frontend for this run."
                : "Preview fills in as the frontend agent reports screens."}
          </p>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-background p-1.5">
            <Search className="ml-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
              Search anything…
            </span>
            <span className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
              Search
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`rounded-lg border border-border ${large ? "h-32 sm:h-40" : "h-16"}`}
              style={{
                background: `linear-gradient(135deg, oklch(0.4 ${0.08 + i * 0.03} ${260 + i * 25}), oklch(0.26 0.02 265))`,
              }}
            />
          ))}
        </div>
      </div>
    </>
  );
}

