// Deterministic manager-agent responder. This is rule-based, not an LLM call —
// the UI labels it as such so it is never presented as real model output.
export function managerReply(input: string, projectName: string, progress: number): string {
  const q = input.toLowerCase();
  if (q.includes("progress") || q.includes("status"))
    return `Current build ${projectName || "(none)"} is at ${progress}% — agent status is on the Agent Monitor page.`;
  if (q.includes("stack") || q.includes("tech"))
    return "The default stack comes from Settings → Default stack. Change it there and the next run will use it.";
  if (q.includes("deploy"))
    return "Deployments unlock once a run reaches 100%. Until then the Deploy latest button stays disabled.";
  if (q.includes("file"))
    return "Every file an agent produces is listed in Code Explorer, filterable by layer.";
  if (q.includes("credit") || q.includes("cost"))
    return "Each agent consumes 340 credits, so a full 12-agent run costs 4,080 credits.";
  return "Noted. This assistant answers from local build state only — it does not run a model.";
}
