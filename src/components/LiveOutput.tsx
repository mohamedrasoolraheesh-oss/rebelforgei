import { useEffect, useRef } from "react";
import { useForge } from "@/store/forge-store";

export function LiveOutput() {
  const { logs, clearLogs, runStatus } = useForge();
  const boxRef = useRef<HTMLDivElement>(null);

  // Scroll the log container only — scrollIntoView would drag the whole page.
  useEffect(() => {
    const el = boxRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs.length]);

  return (
    <section className="panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={
              runStatus === "running"
                ? "size-2.5 animate-pulse rounded-full bg-success"
                : "size-2.5 rounded-full bg-muted-foreground"
            }
          />
          <h2 className="text-sm font-semibold">Live Output</h2>
          <span className="sr-only">Run status: {runStatus}</span>
        </div>
        <button
          type="button"
          onClick={clearLogs}
          disabled={logs.length === 0}
          className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40"
        >
          Clear
        </button>
      </div>
      <div
        ref={boxRef}
        aria-live="polite"
        className="mt-3 h-56 overflow-y-auto rounded-lg bg-background p-3 font-mono text-xs leading-6 scroll-slim"
      >
        {logs.length === 0 ? (
          <p className="text-muted-foreground">Waiting for a build to start…</p>
        ) : (
          logs.map((line) => (
            <p key={line.id} className="break-words text-terminal">
              <span className="text-muted-foreground">[{line.time}]</span> {line.agent}:{" "}
              {line.message}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
