import { createFileRoute } from "@tanstack/react-router";
import { PrototypesPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/prototypes")({
  head: () => ({
    meta: [
      { title: "My Prototypes — ForgeAI" },
      { name: "description", content: "Browse and manage your saved ForgeAI application prototypes." },
      { property: "og:title", content: "My Prototypes — ForgeAI" },
      { property: "og:description", content: "Browse and manage your saved ForgeAI application prototypes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrototypesPage,
});