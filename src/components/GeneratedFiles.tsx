import { Check, Copy, Download, FileCode2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FILE_KINDS, type FileKind } from "@/lib/forge-data";
import { contentFor } from "@/lib/file-content";
import { useForge } from "@/store/forge-store";
import { cn } from "@/lib/utils";

export function GeneratedFiles({ limit }: { limit?: number }) {
  const { files, prompt, projectName, settings } = useForge();
  const [filter, setFilter] = useState<FileKind | "All">("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const visible = useMemo(() => {
    const list = filter === "All" ? files : files.filter((f) => f.kind === filter);
    return limit ? list.slice(0, limit) : list;
  }, [files, filter, limit]);

  const found = files.find((f) => f.id === openId) ?? null;
  // Files written before contents were stored still show real code: it is
  // regenerated from the same source the agents use.
  const open = found
    ? {
        ...found,
        content:
          found.content ||
          contentFor(found.name, { projectName, prompt, stack: settings.stack }),
      }
    : null;

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const copy = async (file: { name: string; content: string }) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const download = (file: { name: string; content: string }) => {
    const url = URL.createObjectURL(new Blob([file.content], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="panel p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Generated Files</h2>
        <span className="text-xs text-muted-foreground">{files.length} files</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {(["All", ...FILE_KINDS] as const).map((kind) => (
          <button
            key={kind}
            onClick={() => setFilter(kind)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              filter === kind
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground",
            )}
          >
            {kind}
          </button>
        ))}
      </div>

      <ul className="mt-3 divide-y divide-border">
        {visible.length === 0 && (
          <li className="py-6 text-center text-xs text-muted-foreground">
            No files yet — start a build to generate code.
          </li>
        )}
        {visible.map((file) => (
          <li key={file.id}>
            <button
              type="button"
              onClick={() => setOpenId(file.id)}
              className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:text-primary"
            >
              <FileCode2 className="size-4 shrink-0 text-primary" />
              <span className="truncate text-sm font-medium">{file.name}</span>
              <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                {file.path}
              </span>
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">{file.kind}</span>
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${open.name} source`}
          className="fixed inset-0 z-50 flex flex-col bg-background/95 p-4 backdrop-blur"
        >
          <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 pb-3">
            <p className="min-w-0 truncate text-sm font-semibold">
              {open.path}/{open.name}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copy(open)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => download(open)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary"
              >
                <Download className="size-4" /> Download
              </button>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                aria-label="Close file"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary"
              >
                <X className="size-4" /> Close
              </button>
            </div>
          </div>
          <pre className="mx-auto w-full max-w-4xl flex-1 overflow-auto rounded-xl border border-border bg-surface p-4 text-[12px] leading-relaxed">
            <code>{open.content || "This file has no stored contents."}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
