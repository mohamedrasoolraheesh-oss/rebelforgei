import { createFileRoute } from "@tanstack/react-router";
import { PrototypePreviewPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/prototypes/$prototypeId/preview")({
  head: () => ({ meta: [
    { title: "Saved Prototype Preview — ForgeAI" },
    { name: "description", content: "Preview and update the real saved content in your ForgeAI prototype." },
    { property: "og:title", content: "Saved Prototype Preview — ForgeAI" },
    { property: "og:description", content: "Preview and update the real saved content in your ForgeAI prototype." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PrototypePreviewRoute,
});

function PrototypePreviewRoute() {
  const { prototypeId } = Route.useParams();
  return <PrototypePreviewPage prototypeId={prototypeId} />;
}