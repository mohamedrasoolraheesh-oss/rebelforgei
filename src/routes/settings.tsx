import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — ForgeAI" },
      { name: "description", content: "Configure agent concurrency, default stack and notification preferences for ForgeAI." },
      { property: "og:title", content: "Settings — ForgeAI" },
      { property: "og:description", content: "Tune how your AI agents build software." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [stack, setStack] = useState("React + FastAPI + PostgreSQL");
  const [concurrency, setConcurrency] = useState(3);
  const [notify, setNotify] = useState(true);

  return (
    <AppShell title="Settings">
      <div className="mx-auto max-w-2xl space-y-4">
        <h2 className="text-2xl font-bold">Settings</h2>

        <section className="panel space-y-4 p-4">
          <label className="block">
            <span className="text-sm font-medium">Default stack</span>
            <select
              value={stack}
              onChange={(e) => setStack(e.target.value)}
              className="mt-2 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option>React + FastAPI + PostgreSQL</option>
              <option>Next.js + Node.js + MySQL</option>
              <option>React Native + Go + Redis</option>
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium">Agent concurrency: {concurrency}</span>
            <input
              type="range"
              min={1}
              max={6}
              value={concurrency}
              onChange={(e) => setConcurrency(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--color-primary)]"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-sm font-medium">Email me when a build finishes</span>
            <input
              type="checkbox"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
              className="size-4 accent-[var(--color-primary)]"
            />
          </label>

          <button
            onClick={() => toast.success("Settings saved")}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
          >
            Save changes
          </button>
        </section>
      </div>
    </AppShell>
  );
}
