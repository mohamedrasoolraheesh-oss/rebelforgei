import { createFileRoute } from "@tanstack/react-router";
import { HelpPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/help")({
  head: () => ({ meta: [
    { title: "Help & Support — ForgeAI" },
    { name: "description", content: "Find answers about saved prototypes, sample data, and the ForgeAI workspace." },
    { property: "og:title", content: "Help & Support — ForgeAI" },
    { property: "og:description", content: "Find answers about saved prototypes, sample data, and the ForgeAI workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HelpPage,
});