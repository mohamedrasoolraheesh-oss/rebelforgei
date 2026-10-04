import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  message: z.string().trim().min(1, "Write a message").max(2000),
});

const SYSTEM_PROMPT = `You are the ForgeAI build assistant inside an agent build console.
You help the signed-in user understand their build runs, generated files, credits, releases and next steps.
Be concise (under 150 words unless asked for detail), practical and honest.
You can and should write real code when asked: use fenced markdown code blocks with a language tag, and give complete, runnable snippets rather than pseudo-code.
Use markdown (headings, lists, tables, code) so answers render well.
The 12 agents (manager, planner, requirement, architecture, database, backend, frontend, testing, documentation, deployment, review, security) write code with AI. Releasing a build hosts its index.html at a public link with a built-in data service (form submissions and window.forge.add/list); AI-written server code is not executed.
Each run costs 4,080 credits (340 per agent).`;

/**
 * Persists the user's message, asks the Lovable AI Gateway for a reply using the
 * caller's recent history plus their live project context, then stores the reply.
 */
export const sendAssistantMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const [{ data: history }, { data: projects }, { data: profile }] = await Promise.all([
      supabase
        .from("chat_messages")
        .select("role, content")
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("projects")
        .select("name, status, stack, files_count, credits_used")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase.from("profiles").select("credits, stack").eq("id", userId).maybeSingle(),
    ]);

    const { error: insertError } = await supabase
      .from("chat_messages")
      .insert({ user_id: userId, role: "user", content: data.message });
    if (insertError) throw new Error(insertError.message);

    const contextBlock = [
      `Credit balance: ${profile?.credits ?? "unknown"}`,
      `Default stack: ${profile?.stack ?? "unknown"}`,
      projects?.length
        ? `Recent projects: ${projects
            .map(
              (p) =>
                `${p.name} (${p.status}, ${p.stack}, ${p.files_count} files, ${p.credits_used} credits)`,
            )
            .join("; ")}`
        : "Recent projects: none yet",
    ].join("\n");

    const messages = [
      { role: "system", content: `${SYSTEM_PROMPT}\n\nCurrent workspace state:\n${contextBlock}` },
      ...(history ?? [])
        .slice()
        .reverse()
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: data.message },
    ];

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured for this project");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: "google/gemini-3.7-flash", messages }),
    });

    if (response.status === 429) {
      throw new Error("Rate limit reached — try again in a moment.");
    }
    if (response.status === 402) {
      throw new Error("AI credits are exhausted for this workspace.");
    }
    if (!response.ok) {
      throw new Error(`Assistant unavailable (${response.status})`);
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = payload.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("The assistant returned an empty reply");

    const { data: saved, error: replyError } = await supabase
      .from("chat_messages")
      .insert({ user_id: userId, role: "assistant", content: reply })
      .select("id, created_at")
      .single();
    if (replyError) throw new Error(replyError.message);

    return { id: saved.id, content: reply, createdAt: saved.created_at };
  });
