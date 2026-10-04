import { createFileRoute } from "@tanstack/react-router";
import { liveProject, sdkScript } from "@/lib/site-host.server";

const notFound = () =>
  new Response(
    "<!doctype html><title>Site not live</title><body style=\"font-family:sans-serif;padding:40px\"><h1>This site isn't live</h1><p>It hasn't been released yet, or its release was removed.</p></body>",
    { status: 404, headers: { "content-type": "text/html; charset=utf-8" } },
  );

export const Route = createFileRoute("/api/public/sites/$projectId")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const live = await liveProject(params.projectId);
        if (!live) return notFound();
        const { data: file } = await live.db
          .from("project_files")
          .select("content")
          .eq("project_id", live.project.id)
          .eq("name", "index.html")
          .not("content", "is", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!file?.content) return notFound();

        const origin = new URL(request.url).origin;
        const sdk = sdkScript(live.project.id, origin);
        const raw = file.content;
        const html = /<head[^>]*>/i.test(raw)
          ? raw.replace(/<head[^>]*>/i, (m) => m + sdk)
          : sdk + raw;

        return new Response(html, {
          headers: {
            "content-type": "text/html; charset=utf-8",
            // Generated code runs in an isolated origin so it can never touch
            // ForgeAI accounts or sessions on this domain.
            "content-security-policy":
              "sandbox allow-scripts allow-forms allow-popups allow-modals",
            "x-content-type-options": "nosniff",
            "cache-control": "public, max-age=30",
          },
        });
      },
    },
  },
});
