import { FileCode2 } from "lucide-react";
import { useMemo, useState } from "react";
import { FILE_KINDS, type FileKind } from "@/lib/forge-data";
import { useForge } from "@/store/forge-store";
import { cn } from "@/lib/utils";

export function GeneratedFiles({ limit }: { limit?: number }) {
  const { files } = useForge();
  const [filter, setFilter] = useState<FileKind | "All">("All");

  const visible = useMemo(() => {
    const list = filter === "All" ? files : files.filter((f) => f.kind === filter);
    return limit ? list.slice(0, limit) : list;
  }, [files, filter, limit]);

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
          <li key={file.id} className="flex items-center gap-3 py-2.5">
            <FileCode2 className="size-4 shrink-0 text-primary" />
            <span className="truncate text-sm font-medium">{file.name}</span>
            <span className="truncate text-xs text-muted-foreground">{file.path}</span>
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">{file.kind}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
