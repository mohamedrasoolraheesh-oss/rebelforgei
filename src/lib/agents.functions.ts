import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { AGENTS, type AgentKey } from "@/lib/forge-data";
import { contentFor } from "@/lib/file-content";

const inputSchema = z.object({
  projectId: z.string().uuid(),
  agentKey: z.string().min(1),
});

const ROLES: Record<AgentKey, string> = {
  manager: "You break the request into a delivery brief: scope, risks, milestones.",
  planner: "You write the execution plan: ordered tasks with owners and estimates.",
  requirement: "You write functional and non-functional requirements with acceptance criteria.",
  architecture: "You design the system architecture: services, data flow, integrations.",
  database: "You design a normalized PostgreSQL schema with indexes and constraints.",
  backend: "You write real, runnable backend API code for the chosen stack.",
  frontend:
    "Build the complete customer-facing website from every requirement in the product brief, not a prototype or generic mockup. index.html must be a complete, standalone, styled, responsive and interactive website (inline CSS and JS, no external assets); implement the requested pages, workflows, fields and working controls. Do not claim unavailable integrations succeeded. When released it is hosted with a built-in data service: forms save automatically using the form name as the collection, and scripts can call `await window.forge.add(collection, object)` and `await window.forge.list(collection)` (newest-first) for shared data, with an offline fallback.",
  testing: "You write real end-to-end tests covering the main user journeys.",
  documentation: "You write the project README: what it does, setup, scripts, structure.",
  deployment: "You write production deployment configuration for the chosen stack.",
  review: "You write a code review with concrete, specific findings and fixes.",
  security: "You write a security review: threats, mitigations, checklist results.",
};

interface GeneratedPayload {
  summary?: string;
  files?: { name?: string; content?: string }[];
}

function parseJson(text: string): GeneratedPayload | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as GeneratedPayload;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as GeneratedPayload;
    } catch {
      return null;
    }
  }
}

/**
 * Runs one agent of the pipeline against the real AI backend: the model writes
 * the agent's files for this specific project, and the rows are persisted for
 * the signed-in owner. The customer website is generated as a complete HTML
 * application and is never replaced with a local mockup on failure.
 */
export const runAgentStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const def = AGENTS.find((a) => a.key === data.agentKey);
    if (!def) throw new Error("Unknown agent");

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, name, prompt, stack")
      .eq("id", data.projectId)
      .maybeSingle();
    if (projectError) throw new Error(projectError.message);
    if (!project) throw new Error("Project not found");

    const ctx = { projectName: project.name, prompt: project.prompt, stack: project.stack };
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured for this project");

    const wanted = def.files.map((f) => f.name);
    const userPrompt = [
      `Product request: ${project.prompt}`,
      `Project name: ${project.name}`,
      `Technology stack: ${project.stack}`,
      `Your role: ${ROLES[def.key]}`,
      wanted.length
        ? `Produce exactly these files: ${wanted.join(", ")}. Each file must be complete and directly usable — no placeholders, no "TODO", no truncation.`
        : "You produce no files in this step.",
      `Respond with JSON only: {"summary": "one sentence, max 90 chars, describing what you produced", "files": [${wanted
        .map((n) => `{"name": "${n}", "content": "..."}`)
        .join(", ")}]}`,
    ].join("\n");

    let summary = def.doneMessage;
    const generated: Record<string, string> = {};
    let usedAi = false;

    const isWebsiteAgent = def.key === "frontend" && wanted.includes("index.html");
    if (isWebsiteAgent) {
      const { generateProjectSite } = await import("@/lib/site-generation.server");
      generated["index.html"] = await generateProjectSite({
        apiKey,
        projectName: project.name,
        prompt: project.prompt,
        stack: project.stack,
      });
      usedAi = true;
      summary = "Complete customer website generated from the full product brief";
    } else {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: "google/gemini-3.7-flash",
          messages: [
            {
              role: "system",
              content:
                "You are one specialised agent inside an automated software factory. You output production-quality code and documents for the exact product described. Reply with raw JSON only — no markdown fences, no commentary.",
            },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (response.status === 429) throw new Error("AI rate limit reached — try again in a moment.");
      if (response.status === 402) throw new Error("AI credits are exhausted for this workspace.");

      if (response.ok) {
        const payload = (await response.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const parsed = parseJson(payload.choices?.[0]?.message?.content ?? "");
        if (parsed) {
          usedAi = true;
          if (parsed.summary) summary = parsed.summary.slice(0, 120);
          for (const file of parsed.files ?? []) {
            if (file?.name && typeof file.content === "string" && file.content.trim()) {
              generated[file.name] = file.content;
            }
          }
        }
      } else {
        const detail = await response.text();
        console.error("agent gateway error", response.status, detail.slice(0, 300));
      }
    }

    if (!def.files.length) {
      return { summary, usedAi, files: [] as { id: string; name: string; path: string; kind: string; content: string; createdAt: string }[] };
    }

    const rows = def.files.map((f) => ({
      project_id: project.id,
      user_id: userId,
      name: f.name,
      path: f.path,
      kind: f.kind,
      content: generated[f.name] ?? contentFor(f.name, ctx),
    }));

    const { data: inserted, error: insertError } = await supabase
      .from("project_files")
      .insert(rows)
      .select("id, name, path, kind, content, created_at");
    if (insertError) throw new Error(insertError.message);

    return {
      summary,
      usedAi,
      files: (inserted ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        path: f.path,
        kind: f.kind,
        content: f.content ?? "",
        createdAt: f.created_at,
      })),
    };
  });
