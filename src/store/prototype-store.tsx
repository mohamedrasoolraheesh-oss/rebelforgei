import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";
import {
  makeDemoPrototype,
  makeNewPrototypeContent,
  type PrototypeCategory,
  type PrototypeContent,
} from "@/lib/prototype-data";

export type PrototypeRow = Tables<"prototypes">;
export type PrototypeDraft = {
  prototype_name: string;
  description: string;
  category: PrototypeCategory;
  status?: string;
  configuration?: Record<string, unknown>;
  generated_content?: PrototypeContent;
};
type SaveResult = { ok: true; prototype?: PrototypeRow } | { ok: false; error: string };
type PrototypeState = {
  prototypes: PrototypeRow[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  create: (draft: PrototypeDraft) => Promise<SaveResult>;
  update: (id: string, draft: Partial<PrototypeDraft>) => Promise<SaveResult>;
  duplicate: (id: string) => Promise<SaveResult>;
  remove: (id: string) => Promise<SaveResult>;
};

const PrototypeContext = createContext<PrototypeState | null>(null);

export function PrototypeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [prototypes, setPrototypes] = useState<PrototypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [{ data, error: readError }, { data: profile, error: profileError }] = await Promise.all([
      supabase
      .from("prototypes")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
      supabase.from("profiles").select("prototypes_initialized_at").eq("id", userId).maybeSingle(),
    ]);
    if (readError) {
      setError(readError.message);
      setLoading(false);
      return;
    }

    if (profileError) {
      setError(profileError.message);
      setLoading(false);
      return;
    }

    if (!profile?.prototypes_initialized_at) {
      let current = data ?? [];
      if (current.length === 0) {
        const { error: insertError } = await supabase.from("prototypes").insert(makeDemoPrototype(userId));
        if (insertError && insertError.code !== "23505") {
          setError(insertError.message);
          setLoading(false);
          return;
        }
        const { data: seeded, error: seededError } = await supabase
          .from("prototypes")
          .select("*")
          .eq("user_id", userId)
          .order("updated_at", { ascending: false });
        if (seededError) {
          setError(seededError.message);
          setLoading(false);
          return;
        }
        current = seeded ?? [];
      }
      const { error: markError } = await supabase
        .from("profiles")
        .update({ prototypes_initialized_at: new Date().toISOString() })
        .eq("id", userId);
      if (markError) {
        setError(markError.message);
        setLoading(false);
        return;
      }
      setPrototypes(current);
    } else {
      setPrototypes(data ?? []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback<PrototypeState["create"]>(
    async (draft) => {
      const name = draft.prototype_name.trim();
      const description = draft.description.trim();
      if (!name || name.length > 100) return { ok: false, error: "Enter a name under 100 characters." };
      if (!description || description.length > 2000)
        return { ok: false, error: "Enter a description under 2,000 characters." };
      const content = draft.generated_content ?? makeNewPrototypeContent("support-desk");
      const { data, error: insertError } = await supabase
        .from("prototypes")
        .insert({
          user_id: userId,
          prototype_name: name,
          description,
          category: draft.category,
          status: draft.status ?? "active",
          is_demo: false,
          configuration: draft.configuration ?? { template: content.template },
          generated_content: content as unknown as import("@/integrations/supabase/types").Json,
        })
        .select("*")
        .single();
      if (insertError || !data) return { ok: false, error: insertError?.message ?? "Could not create prototype." };
      setPrototypes((current) => [data, ...current]);
      return { ok: true, prototype: data };
    },
    [userId],
  );

  const update = useCallback<PrototypeState["update"]>(
    async (id, draft) => {
      const patch: TablesUpdate<"prototypes"> = { updated_at: new Date().toISOString() };
      if (draft.prototype_name !== undefined) {
        const name = draft.prototype_name.trim();
        if (!name || name.length > 100) return { ok: false, error: "Enter a name under 100 characters." };
        patch["prototype_name"] = name;
      }
      if (draft.description !== undefined) {
        const description = draft.description.trim();
        if (!description || description.length > 2000)
          return { ok: false, error: "Enter a description under 2,000 characters." };
        patch["description"] = description;
      }
      if (draft.category !== undefined) patch["category"] = draft.category;
      if (draft.status !== undefined) patch["status"] = draft.status;
      if (draft.configuration !== undefined) patch["configuration"] = draft.configuration as import("@/integrations/supabase/types").Json;
      if (draft.generated_content !== undefined) patch["generated_content"] = draft.generated_content as unknown as import("@/integrations/supabase/types").Json;
      const { data, error: updateError } = await supabase
        .from("prototypes")
        .update(patch)
        .eq("id", id)
        .eq("user_id", userId)
        .select("*")
        .single();
      if (updateError || !data) return { ok: false, error: updateError?.message ?? "Prototype not found." };
      setPrototypes((current) => current.map((item) => (item.id === id ? data : item)));
      return { ok: true, prototype: data };
    },
    [userId],
  );

  const duplicate = useCallback<PrototypeState["duplicate"]>(
    async (id) => {
      const source = prototypes.find((item) => item.id === id);
      if (!source) return { ok: false, error: "Prototype not found." };
      return create({
        prototype_name: `${source.prototype_name} copy`.slice(0, 100),
        description: source.description,
        category: source.category as PrototypeCategory,
        status: source.status,
        configuration: source.configuration as Record<string, unknown>,
        generated_content: source.generated_content as unknown as PrototypeContent,
      });
    },
    [create, prototypes],
  );

  const remove = useCallback<PrototypeState["remove"]>(
    async (id) => {
      const { error: deleteError } = await supabase
        .from("prototypes")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (deleteError) return { ok: false, error: deleteError.message };
      setPrototypes((current) => current.filter((item) => item.id !== id));
      return { ok: true };
    },
    [userId],
  );

  const value = useMemo(
    () => ({ prototypes, loading, error, reload, create, update, duplicate, remove }),
    [prototypes, loading, error, reload, create, update, duplicate, remove],
  );
  return <PrototypeContext.Provider value={value}>{children}</PrototypeContext.Provider>;
}

export function usePrototypes() {
  const context = useContext(PrototypeContext);
  if (!context) throw new Error("usePrototypes must be used inside PrototypeProvider");
  return context;
}