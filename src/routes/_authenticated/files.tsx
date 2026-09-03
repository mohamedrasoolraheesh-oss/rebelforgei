import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { GeneratedFiles } from "@/components/GeneratedFiles";

export const Route = createFileRoute("/_authenticated/files")({
  head: () => ({
    meta: [
      { title: "Code Explorer — ForgeAI" },
      {
        name: "description",
        content: "Browse and filter every file the ForgeAI agents generated for your project.",
      },
      { property: "og:title", content: "Code Explorer — ForgeAI" },
      {
        property: "og:description",
        content: "Browse generated frontend, backend, database, docs and test files.",
      },
    ],
  }),
  component: FilesPage,
});

function FilesPage() {
  return (
    <AppShell title="Code Explorer">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Code Explorer</h2>
        <p className="text-sm text-muted-foreground">All files produced during the current build</p>
      </div>
      <GeneratedFiles />
    </AppShell>
  );
}
