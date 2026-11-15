import { createFileRoute } from "@tanstack/react-router";
import { PrototypeCreatePage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/prototypes/new")({
  head: () => ({
    meta: [
      { title: "Create Prototype — ForgeAI" },
      { name: "description", content: "Create and save a new application prototype in your ForgeAI workspace." },
      { property: "og:title", content: "Create Prototype — ForgeAI" },
      { property: "og:description", content: "Create and save a new application prototype in your ForgeAI workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrototypeCreatePage,
});