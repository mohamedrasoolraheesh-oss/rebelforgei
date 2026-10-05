import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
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

export async function generateProjectSite(input: {
  apiKey: string;
  projectName: string;
  prompt: string;
  stack: string;
}): Promise<string> {
  const request = getRequest();
  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey: input.apiKey,
    headers: {
      "Lovable-API-Key": input.apiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
    fetch: runIdFetch.fetch,
  });

  const result = streamText({
    model: provider.responses("openai/gpt-6-astra"),
    instructions: SITE_INSTRUCTIONS,
    messages: [
      {
        role: "user",
        content: `Customer's complete product requirements:\n${input.prompt}\n\nProduct name: ${input.projectName}\nRequested implementation stack: ${input.stack}\n\nBuild the complete, professional, interactive website that fulfills this exact request. The entire working website must be in this single HTML document.`,
      },
    ],
    maxRetries: 0,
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

  const output = await result.text;
  let html = output.trim().replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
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

  if (!isCompleteDocument) {
    throw new Error("The AI response was incomplete, so no website prototype was saved.");
  }

  return html;
}