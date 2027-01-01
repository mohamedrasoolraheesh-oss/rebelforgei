import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PrototypeDetailPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/prototypes/$prototypeId")({
  head: () => ({
    meta: [
      { title: "Prototype Workspace — ForgeAI" },
      { name: "description", content: "Open and refine your saved ForgeAI application prototype." },
      { property: "og:title", content: "Prototype Workspace — ForgeAI" },
      { property: "og:description", content: "Open and refine your saved ForgeAI application prototype." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrototypeDetailLayout,
});

function PrototypeDetailLayout() {
  return <Outlet />;
}

function PrototypeDetailRoute() {
  const { prototypeId } = Route.useParams();
  return <PrototypeDetailPage prototypeId={prototypeId} />;
}