import { createFileRoute } from "@tanstack/react-router";
import { ActivityPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/activity")({
  head: () => ({ meta: [
    { title: "Prototype Activity — ForgeAI" },
    { name: "description", content: "Review recent saved-prototype updates in your ForgeAI workspace." },
    { property: "og:title", content: "Prototype Activity — ForgeAI" },
    { property: "og:description", content: "Review recent saved-prototype updates in your ForgeAI workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ActivityPage,
});