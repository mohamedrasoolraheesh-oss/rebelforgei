import { createFileRoute } from "@tanstack/react-router";
import { PrototypeAnalyticsPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [
    { title: "Prototype Analytics — ForgeAI" },
    { name: "description", content: "Review counts and categories for your saved ForgeAI prototypes." },
    { property: "og:title", content: "Prototype Analytics — ForgeAI" },
    { property: "og:description", content: "Review counts and categories for your saved ForgeAI prototypes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PrototypeAnalyticsPage,
});