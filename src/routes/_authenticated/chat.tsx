import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { sendAssistantMessage } from "@/lib/assistant.functions";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Build assistant — ForgeAI" },
      {
        name: "description",
        content:
          "Ask the ForgeAI build assistant about run status, generated files, credits and releases.",
      },
      { property: "og:title", content: "Build assistant — ForgeAI" },
      {
        property: "og:description",
        content: "An AI assistant with context on your builds, files and credits.",
      },
    ],
  }),
  component: ChatPage,
});

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

function ChatPage() {
  const send = useServerFn(sendAssistantMessage);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void supabase
      .from("chat_messages")
      .select("id, role, content")
      .order("created_at", { ascending: true })
      .limit(100)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) toast.error("Couldn't load your chat history", { description: error.message });
        setMessages(
          (data ?? []).map((m) => ({
            id: m.id,
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
          })),
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, busy]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const optimistic: Message = { id: `local-${Date.now()}`, role: "user", content: text };
    setMessages((prev) => [...prev, optimistic]);
    setInput("");
    setBusy(true);
    try {
      const reply = await send({ data: { message: text } });
      setMessages((prev) => [...prev, { id: reply.id, role: "assistant", content: reply.content }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "The assistant didn't respond";
      toast.error(message);
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setInput(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Build assistant">
      <div className="panel mx-auto flex h-[70vh] max-w-3xl flex-col p-4">
        <p className="mb-3 rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground">
          The assistant sees your recent projects, credits and stack. Conversations are saved to
          your account.
        </p>
        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto scroll-slim"
          aria-live="polite"
          aria-busy={busy}
        >
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading conversation…</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ask something like “what did the last run generate?” or “write the SQL for my orders table”.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={
                  m.role === "user"
                    ? "ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground"
                    : "max-w-[92%] rounded-2xl bg-secondary px-4 py-2 text-sm text-secondary-foreground"
                }
              >
                {m.role === "user" ? (
                  m.content
                ) : (
                  <div className="chat-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                )}
              </div>
            ))
          )}
          {busy && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Assistant is thinking…
            </p>
          )}
        </div>
        <form onSubmit={submit} className="mt-3 flex gap-2 border-t border-border pt-3">
          <label htmlFor="chat-input" className="sr-only">
            Message the build assistant
          </label>
          <input
            id="chat-input"
            value={input}
            maxLength={2000}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question or request code…"
            className="min-h-11 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label="Send message"
            className="grid min-h-11 place-items-center rounded-lg bg-primary px-4 text-primary-foreground shadow-glow disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
