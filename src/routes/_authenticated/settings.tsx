import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { STACK_OPTIONS, useForge } from "@/store/forge-store";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — ForgeAI" },
      {
        name: "description",
        content:
          "Configure agent concurrency, default stack and notification preferences for ForgeAI.",
      },
      { property: "og:title", content: "Settings — ForgeAI" },
      { property: "og:description", content: "Tune how your AI agents build software." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, saveSettings, hydrated } = useForge();
  const [stack, setStack] = useState(settings.stack);
  const [concurrency, setConcurrency] = useState(settings.concurrency);
  const [notify, setNotify] = useState(settings.notify);

  // Adopt stored settings once hydration finishes.
  useEffect(() => {
    if (!hydrated) return;
    setStack(settings.stack);
    setConcurrency(settings.concurrency);
    setNotify(settings.notify);
  }, [hydrated, settings]);

  const dirty =
    stack !== settings.stack || concurrency !== settings.concurrency || notify !== settings.notify;

  return (
    <AppShell title="Settings">
      <div className="mx-auto max-w-2xl space-y-4">
        <div>
          <h2 className="text-2xl font-bold">Settings</h2>
          <p className="text-sm text-muted-foreground">
            Saved to your account and applied to the next run.
          </p>
        </div>

        <form
          className="panel space-y-5 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void saveSettings({ stack, concurrency, notify }).then((r) => {
              if (r.ok) toast.success("Settings saved");
              else toast.error("Couldn't save settings", { description: r.error });
            });
          }}
        >
          <div>
            <label htmlFor="stack" className="text-sm font-medium">
              Default stack
            </label>
            <select
              id="stack"
              value={stack}
              onChange={(e) => setStack(e.target.value)}
              className="mt-2 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              {STACK_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted-foreground">
              Recorded on every project a run creates.
            </p>
          </div>

          <div>
            <label htmlFor="concurrency" className="text-sm font-medium">
              Agent concurrency: {concurrency}
            </label>
            <input
              id="concurrency"
              type="range"
              min={1}
              max={6}
              step={1}
              value={concurrency}
              onChange={(e) => setConcurrency(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--color-primary)]"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              How many agents advance per tick — higher finishes runs faster.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="notify" className="text-sm font-medium">
              Toast me when a build finishes
            </label>
            <input
              id="notify"
              type="checkbox"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
              className="size-5 accent-[var(--color-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={!hydrated || !dirty}
            className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
          >
            {dirty ? "Save changes" : "Saved"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
