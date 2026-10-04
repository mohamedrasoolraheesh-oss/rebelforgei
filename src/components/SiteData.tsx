import { Database, RotateCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface SiteRecord {
  id: string;
  collection: string;
  data: unknown;
  created_at: string;
}

/** Shows what visitors have saved through a live site's data service. */
export function SiteData({ projectId }: { projectId: string }) {
  const [records, setRecords] = useState<SiteRecord[] | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("site_records")
      .select("id, collection, data, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) {
      toast.error("Could not load site data");
      setRecords([]);
      return;
    }
    setRecords(data ?? []);
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    const { error } = await supabase.from("site_records").delete().eq("id", id);
    if (error) {
      toast.error("Could not delete record");
      return;
    }
    setRecords((r) => (r ?? []).filter((x) => x.id !== id));
  };

  return (
    <details className="mt-3 rounded-lg border border-border bg-surface">
      <summary className="flex cursor-pointer items-center gap-2 p-2 text-xs font-medium">
        <Database className="size-3.5" /> Saved site data
        <span className="text-muted-foreground">({records?.length ?? "…"})</span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            void load();
          }}
          aria-label="Refresh site data"
          className="ml-auto rounded p-1 hover:bg-secondary"
        >
          <RotateCw className="size-3.5" />
        </button>
      </summary>
      <div className="max-h-56 overflow-y-auto border-t border-border p-2 scroll-slim">
        {!records ? (
          <p className="text-xs text-muted-foreground">Loading…</p>
        ) : records.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nothing saved yet. Form submissions on the live site appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {records.map((r) => (
              <li key={r.id} className="rounded-md bg-background p-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{r.collection}</span>
                  <span className="text-muted-foreground">
                    {new Date(r.created_at).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => void remove(r.id)}
                    aria-label="Delete record"
                    className="ml-auto rounded p-1 text-muted-foreground hover:bg-secondary hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-muted-foreground">
                  {JSON.stringify(r.data, null, 2)}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
