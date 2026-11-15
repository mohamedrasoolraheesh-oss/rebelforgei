import { createFileRoute } from "@tanstack/react-router";
import { TemplatesPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/templates")({
  head: () => ({ meta: [
    { title: "Prototype Templates — ForgeAI" },
    { name: "description", content: "Choose an editable ForgeAI starter template for your next prototype." },
    { property: "og:title", content: "Prototype Templates — ForgeAI" },
    { property: "og:description", content: "Choose an editable ForgeAI starter template for your next prototype." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: TemplatesPage,
});