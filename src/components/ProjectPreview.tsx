import { Maximize2, RotateCw, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { previewHtml } from "@/lib/file-content";
import { useForge } from "@/store/forge-store";

export function ProjectPreview() {
  const { projectName, prompt, runStatus, files, settings } = useForge();
  const [expanded, setExpanded] = useState(false);
  const [nonce, setNonce] = useState(0);

  // The frontend agent writes a real, standalone index.html into the project.
  // Once it exists we render exactly that file; before then we render the page
  // built from the same generator so the preview is never empty mid-run.
  const generated = files.find((f) => f.name === "index.html" && f.content);
  const html = useMemo(() => {
    if (generated) return generated.content;
    if (!prompt) return null;
    return previewHtml({ projectName, prompt, stack: settings.stack });
  }, [generated, prompt, projectName, settings.stack]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const frame = (label: string, className: string) =>
    html ? (
      <iframe
        key={nonce}
        title={label}
        srcDoc={html}
        sandbox="allow-scripts allow-forms"
        className={className}
      />
    ) : (
      <div className="flex h-64 items-center justify-center p-6 text-center text-xs text-muted-foreground">
        Describe a project and start a build — the generated site appears here.
      </div>
    );

  return (
    <section className="panel overflow-hidden">
      {expanded && html && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full screen project preview"
          className="fixed inset-0 z-50 flex flex-col bg-background/95 p-4 backdrop-blur"
        >
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 pb-3">
            <p className="min-w-0 truncate text-sm font-semibold">
              {projectName || "preview"} · live preview
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNonce((n) => n + 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary"
              >
                <RotateCw className="size-4" /> Reload
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close preview"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary"
              >
                <X className="size-4" /> Close
              </button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-5xl flex-1 overflow-hidden rounded-xl border border-border bg-surface">
            {frame("Full screen project preview", "size-full border-0 bg-white")}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <h2 className="text-sm font-semibold">Project Preview</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {generated
              ? "index.html"
              : runStatus === "running"
                ? "building…"
                : html
                  ? "draft"
                  : "no build yet"}
          </span>
          <button
            type="button"
            disabled={!html}
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Maximize2 className="size-4" /> Open preview
          </button>
        </div>
      </div>

      <div className="m-4 overflow-hidden rounded-xl border border-border bg-surface">
        {frame("Project preview", "h-72 w-full border-0 bg-white")}
      </div>
    </section>
  );
}
