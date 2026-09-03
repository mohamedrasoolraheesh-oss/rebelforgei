import { createFileRoute } from "@tanstack/react-router";
import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { managerReply } from "@/lib/manager-reply";
import { useForge } from "@/store/forge-store";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Build assistant — ForgeAI" },
      {
        name: "description",
        content:
          "Ask the ForgeAI build assistant about run status, files, credits and deployments.",
      },
      { property: "og:title", content: "Build assistant — ForgeAI" },
      { property: "og:description", content: "Answers drawn from your current build state." },
    ],
  }),
  component: ChatPage,
});

interface Message {
  id: string;
  role: "user" | "agent";
  text: string;
}

function ChatPage() {
  const { projectName, stats } = useForge();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "agent",
      text: "I answer from your local build state — run status, files, credits and deployments.",
    },
  ]);
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const base = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: `${base}-u`, role: "user", text: text.slice(0, 1000) },
      { id: `${base}-a`, role: "agent", text: managerReply(text, projectName, stats.progress) },
    ]);
    setInput("");
  };

  return (
    <AppShell title="Build assistant">
      <div className="panel mx-auto flex h-[70vh] max-w-3xl flex-col p-4">
        <p className="mb-3 rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground">
          Rule-based assistant — it reads your build state and does not call a language model.
        </p>
        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto scroll-slim"
          aria-live="polite"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-auto max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground"
                  : "max-w-[85%] rounded-2xl bg-secondary px-4 py-2 text-sm text-secondary-foreground"
              }
            >
              {m.text}
            </div>
          ))}
        </div>
        <form onSubmit={send} className="mt-3 flex gap-2 border-t border-border pt-3">
          <label htmlFor="chat-input" className="sr-only">
            Message the build assistant
          </label>
          <input
            id="chat-input"
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the build…"
            className="min-h-11 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send message"
            className="grid min-h-11 place-items-center rounded-lg bg-primary px-4 text-primary-foreground shadow-glow disabled:opacity-50"
          >
            <Send className="size-4" />
          </button>
        </form>
      </div>
    </AppShell>
  );
}
