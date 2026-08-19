import { useEffect, useRef } from "react";
import { useForge } from "@/store/forge-store";

export function LiveOutput() {
  const { logs, clearLogs, runStatus } = useForge();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [logs.length]);

  return (
    <section className="panel p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={
              runStatus === "running"
                ? "size-2.5 animate-pulse rounded-full bg-success"
                : "size-2.5 rounded-full bg-muted-foreground"
            }
          />
          <h2 className="text-sm font-semibold">Live Output</h2>
        </div>
        <button
          onClick={clearLogs}
          className="rounded-md border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          Clear
        </button>
      </div>
      <div className="mt-3 h-56 overflow-y-auto rounded-lg bg-background p-3 font-mono text-xs leading-6 scroll-slim">
        {logs.length === 0 ? (
          <p className="text-muted-foreground">Waiting for a build to start…</p>
        ) : (
          logs.map((line) => (
            <p key={line.id} className="text-terminal">
              <span className="text-muted-foreground">[{line.time}]</span> {line.agent}:{" "}
              {line.message}
            </p>
          ))
        )}
        <div ref={endRef} />
      </div>
    </section>
  );
}
