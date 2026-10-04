import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  MAX_RECORD_BYTES,
  MAX_RECORDS_PER_SITE,
  SITE_CORS,
  liveProject,
} from "@/lib/site-host.server";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: SITE_CORS });

const collectionSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[\w:. -]+$/);

const postSchema = z.object({
  collection: collectionSchema,
  data: z.record(z.string().max(100), z.unknown()),
});

export const Route = createFileRoute("/api/public/sites/$projectId/data")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: SITE_CORS }),
      GET: async ({ request, params }) => {
        const live = await liveProject(params.projectId);
        if (!live) return json({ error: "Site is not live" }, 404);
        const parsed = collectionSchema.safeParse(
          new URL(request.url).searchParams.get("collection") ?? "",
        );
        if (!parsed.success) return json({ error: "Invalid collection" }, 400);
        const { data, error } = await live.db
          .from("site_records")
          .select("id, data, created_at")
          .eq("project_id", live.project.id)
          .eq("collection", parsed.data)
          .order("created_at", { ascending: false })
          .limit(100);
        if (error) return json({ error: "Could not load records" }, 500);
        return json({
          records: (data ?? []).map((r) => ({ id: r.id, ...(r.data as object), createdAt: r.created_at })),
        });
      },
      POST: async ({ request, params }) => {
        const live = await liveProject(params.projectId);
        if (!live) return json({ error: "Site is not live" }, 404);
        const text = await request.text();
        if (text.length > MAX_RECORD_BYTES) return json({ error: "Record is too large" }, 413);
        let body: unknown;
        try {
          body = JSON.parse(text);
        } catch {
          return json({ error: "Invalid JSON" }, 400);
        }
        const parsed = postSchema.safeParse(body);
        if (!parsed.success) return json({ error: "Invalid record" }, 400);

        const { count } = await live.db
          .from("site_records")
          .select("id", { count: "exact", head: true })
          .eq("project_id", live.project.id);
        if ((count ?? 0) >= MAX_RECORDS_PER_SITE)
          return json({ error: "This site has reached its storage limit" }, 429);

        const { data, error } = await live.db
          .from("site_records")
          .insert({
            project_id: live.project.id,
            user_id: live.project.user_id,
            collection: parsed.data.collection,
            data: parsed.data.data as never,
          })
          .select("id")
          .single();
        if (error) return json({ error: "Could not save" }, 500);
        return json({ ok: true, id: data.id }, 201);
      },
    },
  },
});
