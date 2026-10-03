import { Maximize2, RotateCw, Terminal, X } from "lucide-react";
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
    const raw = generated
      ? generated.content
      : prompt
        ? previewHtml({ projectName, prompt, stack: settings.stack })
        : null;
    if (!raw) return null;
    // The preview is sandboxed (no same-origin access to this app), so give
    // generated pages an in-memory storage they can use without crashing.
    const shim = `<script>(function(){function S(){var d={};return{getItem:function(k){return k in d?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}try{window.localStorage}catch(e){Object.defineProperty(window,"localStorage",{value:S()});Object.defineProperty(window,"sessionStorage",{value:S()})}})();</script>`;
    // Capture what the generated code actually does when it runs: console
    // output, uncaught errors and load timing are posted back to this app.
    const capture = `<script>(function(){var t0=Date.now();function send(l,a){try{parent.postMessage({__forgeRun:1,level:l,text:Array.prototype.map.call(a,function(x){try{return typeof x==="string"?x:JSON.stringify(x)}catch(e){return String(x)}}).join(" ")},"*")}catch(e){}}["log","info","warn","error"].forEach(function(l){var o=console[l];console[l]=function(){send(l,arguments);return o&&o.apply(console,arguments)}});window.addEventListener("error",function(e){send("error",["Uncaught "+(e.message||"error")+(e.lineno?" (line "+e.lineno+")":"")])});window.addEventListener("unhandledrejection",function(e){send("error",["Unhandled promise rejection: "+(e.reason&&e.reason.message||e.reason)])});window.addEventListener("load",function(){send("system",["Page loaded in "+(Date.now()-t0)+" ms · "+document.querySelectorAll("*").length+" elements · "+document.scripts.length+" scripts executed"])})})();</script>`;
    const inject = capture + shim;
    return /<head[^>]*>/i.test(raw) ? raw.replace(/<head[^>]*>/i, (m) => m + inject) : inject + raw;
  }, [generated, prompt, projectName, settings.stack]);

  const [output, setOutput] = useState<{ id: number; level: string; text: string }[]>([]);
  useEffect(() => {
    setOutput([]);
  }, [html, nonce]);
  useEffect(() => {
    let id = 0;
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { __forgeRun?: number; level?: string; text?: string } | null;
      if (!d || d.__forgeRun !== 1 || typeof d.text !== "string") return;
      const line = { id: ++id + Date.now(), level: String(d.level), text: d.text.slice(0, 500) };
      setOutput((o) => [...o.slice(-199), line]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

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
      {html && (
        <div className="mx-4 mb-4">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Terminal className="size-3.5" /> Run output
            </p>
            <button
              type="button"
              onClick={() => setNonce((n) => n + 1)}
              className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              Run again
            </button>
          </div>
          <div
            aria-live="polite"
            className="mt-2 max-h-40 overflow-y-auto rounded-lg bg-background p-2 font-mono text-xs leading-5 scroll-slim"
          >
            {output.length === 0 ? (
              <p className="text-muted-foreground">Running generated code…</p>
            ) : (
              output.map((l) => (
                <p
                  key={l.id}
                  className={
                    l.level === "error"
                      ? "break-words text-destructive"
                      : l.level === "warn"
                        ? "break-words text-warning"
                        : l.level === "system"
                          ? "break-words text-success"
                          : "break-words text-terminal"
                  }
                >
                  {l.level === "system" ? "✓ " : `[${l.level}] `}
                  {l.text}
                </p>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
