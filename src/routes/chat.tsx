import { createFileRoute } from "@tanstack/react-router";
import { Send } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useForge } from "@/store/forge-store";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "AI Chat — ForgeAI" },
      { name: "description", content: "Chat with the ForgeAI manager agent about your build, stack choices and next steps." },
      { property: "og:title", content: "AI Chat — ForgeAI" },
      { property: "og:description", content: "Ask the manager agent anything about your generated project." },
    ],
  }),
  component: ChatPage,
});

interface Message {
  id: number;
  role: "user" | "agent";
  text: string;
}

export function reply(input: string, projectName: string, progress: number) {
  const q = input.toLowerCase();
  if (q.includes("progress") || q.includes("status"))
    return `Current build ${projectName || "(none)"} is at ${progress}% — I'll flag blockers as agents report in.`;
  if (q.includes("stack") || q.includes("tech"))
    return "The architecture agent picked a typed React frontend, a Python API layer and PostgreSQL with migrations. I can swap any layer on request.";
  if (q.includes("deploy"))
    return "Once the testing and security agents finish, the deployment agent prepares a container image and a preview environment.";
  return "Noted. I'll pass that to the planner agent and adjust the task graph for the next run.";
}

function ChatPage() {
  const { projectName, stats } = useForge();
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: "agent", text: "Hi, I'm the manager agent. Ask me about your build." },
  ]);
  const [input, setInput] = useState("");

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const base = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: base, role: "user", text },
      { id: base + 1, role: "agent", text: reply(text, projectName, stats.progress) },
    ]);
    setInput("");
  };

  return (
    <AppShell title="AI Chat">
      <div className="panel mx-auto flex h-[70vh] max-w-3xl flex-col p-4">
        <div className="flex-1 space-y-3 overflow-y-auto scroll-slim">
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-auto max-w-[80%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground"
                  : "max-w-[80%] rounded-2xl bg-secondary px-4 py-2 text-sm text-secondary-foreground"
              }
            >
              {m.text}
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2 border-t border-border pt-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Ask about the build…"
            className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={send}
            aria-label="Send message"
            className="rounded-lg bg-primary px-4 text-primary-foreground shadow-glow"
          >
            <Send className="size-4" />
          </button>
        </div>
      </div>
    </AppShell>
  );
}
