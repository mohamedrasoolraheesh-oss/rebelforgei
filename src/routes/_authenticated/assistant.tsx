import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({ meta: [
    { title: "Prototype Assistant — ForgeAI" },
    { name: "description", content: "Explore clearly labeled demonstration suggestions for your prototypes." },
    { property: "og:title", content: "Prototype Assistant — ForgeAI" },
    { property: "og:description", content: "Explore clearly labeled demonstration suggestions for your prototypes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AssistantPage,
});