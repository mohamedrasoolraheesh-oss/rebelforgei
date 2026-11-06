import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { streamText, type LanguageModel } from "ai";
import { getRequest } from "@tanstack/react-start/server";
import { createLovableAiGatewayRunIdFetch, getLovableAiGatewayRunId } from "./ai-gateway-run-id.server";

const SITE_INSTRUCTIONS = `You are a senior product engineer and product designer creating a complete customer-facing web application from a product brief.
Return ONLY one complete HTML document, beginning with <!doctype html> and ending with </html>. Do not use markdown fences or explanatory text.

Deliver a real product, not a mockup or marketing-only placeholder:
- Carefully identify every user-facing requirement in the brief and implement all of them. Include every named audience, page, workflow, data field, calculation, integration expectation and edge case that can be delivered in a standalone website. Do not silently omit requested functionality.
- Build the actual usable experience as the first screen. Include the product's essential views and working navigation, forms with validation and helpful success/error states, interactive controls, search/filter/sort or data management where the brief calls for it, and meaningful empty/loading states where relevant.
- Every visible button, navigation item and form must do something. No dead controls, fake actions, "coming soon", lorem ipsum, TODOs, or claims of a working external integration that is not actually available.
- Make the interface feel professionally art-directed for this specific product and its customers: precise hierarchy, legible typography, intentional color, useful information density, polished responsive layouts down to 360px, visible keyboard focus, accessible labels and sensible reduced-motion behavior. Use inline SVG or CSS artwork where it helps; do not depend on remote assets, fonts or scripts.
- Implement interactions in self-contained vanilla JavaScript. Keep state in memory when offline. For customer-submitted or shared data, use window.forge.add(collection, object) and window.forge.list(collection) when available, with an in-memory fallback when offline. Forms must prevent default navigation, validate, persist when the data service exists, and show their actual saved/failed state.
- Use semantic HTML, inline CSS and scripts; no framework, CDN, external dependency, credential, or server-only code in the page. Handle data/service failures without uncaught errors.
- Treat the project brief as the source of truth. Do not invent prices, business policies, contact details or integrations. If an external service needs credentials or infrastructure unavailable in this standalone release, clearly distinguish that boundary in the interface rather than faking success.

Before writing the document, internally map each requirement to a visible view or working interaction and verify the page is coherent on both phone and desktop. Keep the implementation focused on the complete customer request, not generic dashboard filler.`;

function buildUserPrompt(input: { projectName: string; prompt: string; stack: string }): string {
  return `Customer's complete product requirements:\n${input.prompt}\n\nProduct name: ${input.projectName}\nRequested implementation stack: ${input.stack}\n\nBuild the complete, professional, interactive website that fulfills this exact request. The entire working website must be in this single HTML document.`;
}

function validateSiteDocument(raw: string): string | null {
  let html = raw.trim().replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
  const documentStart = html.search(/<!doctype html|<html\b/i);
  if (documentStart > 0) html = html.slice(documentStart);

  const isCompleteDocument =
    html.length > 800 &&
    /<!doctype html/i.test(html) &&
    /<html\b/i.test(html) &&
    /<head\b/i.test(html) &&
    /<body\b/i.test(html) &&
    /<h1\b/i.test(html) &&
    /<script\b/i.test(html) &&
    /<\/html>\s*$/i.test(html);

  return isCompleteDocument ? html : null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

// The gateway answers an empty allowance with a failed/empty stream whose
// SDK message ("No output generated…") hides the cause. Detect it and stop
// the whole fallback chain — other providers fail identically.
function isCreditExhaustion(text: string): boolean {
  return /insufficient|credit|quota|exhaust|payment required|\b402\b/i.test(text);
}

export async function generateProjectSite(input: {
  apiKey: string;
  projectName: string;
  prompt: string;
  stack: string;
}): Promise<string> {
  const request = getRequest();
  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const openai = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey: input.apiKey,
    headers: {
      "Lovable-API-Key": input.apiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
    fetch: runIdFetch.fetch,
  });
  const anthropic = createAnthropic({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey: input.apiKey,
    headers: { "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const userPrompt = buildUserPrompt(input);
  // streamText hides the real gateway error behind "No output generated"; keep it.
  let streamError: unknown = null;
  const onError = ({ error }: { error: unknown }) => {
    streamError = error;
  };

  // Try each AI in turn: if one fails or returns an incomplete document,
  // fall back to the next instead of abandoning the build.
  const attempts: Array<{ name: string; run: () => Promise<string> }> = [
    {
      name: "openai/gpt-6-astra",
      run: async () => {
        const result = streamText({
          model: openai.responses("openai/gpt-6-astra"),
          instructions: SITE_INSTRUCTIONS,
          messages: [{ role: "user", content: userPrompt }],
          maxRetries: 0,
          onError,
          providerOptions: {
            openai: {
              forceReasoning: true,
              reasoningEffort: "low",
              reasoningSummary: "auto",
              store: false,
              include: ["reasoning.encrypted_content"],
            },
          },
        });
        return result.text;
      },
    },
    {
      name: "google/gemini-4-argon",
      run: async () => {
        const result = streamText({
          model: openai.chat("google/gemini-4-argon") as unknown as LanguageModel,
          system: SITE_INSTRUCTIONS,
          messages: [{ role: "user", content: userPrompt }],
          maxRetries: 0,
          onError,
        });
        return result.text;
      },
    },
    {
      name: "anthropic/claude-sonnet-5",
      run: async () => {
        const result = streamText({
          model: anthropic("anthropic/claude-sonnet-5"),
          system: SITE_INSTRUCTIONS,
          messages: [{ role: "user", content: userPrompt }],
          maxOutputTokens: 64000,
          maxRetries: 0,
          onError,
        });
        return result.text;
      },
    },
  ];

  const failures: string[] = [];
  for (const attempt of attempts) {
    try {
      const output = await attempt.run();
      const html = validateSiteDocument(output);
      if (html) return html;
      failures.push(`${attempt.name}: returned an incomplete document`);
    } catch (error) {
      const underlying = streamError as { statusCode?: number; message?: string } | null;
      streamError = null;
      const message = underlying
        ? `${underlying.statusCode ? `HTTP ${underlying.statusCode}: ` : ""}${errorMessage(underlying)}`
        : errorMessage(error);
      if (isCreditExhaustion(message)) {
        throw new Error(
          "AI credits are exhausted for this workspace — add credits in workspace billing settings, then resume the build.",
        );
      }
      failures.push(`${attempt.name}: ${message}`);
    }
  }

  throw new Error(
    `All AI providers failed to generate the website, so nothing was saved. ${failures.join(" | ")}`,
  );
}
