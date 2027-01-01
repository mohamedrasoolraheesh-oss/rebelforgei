import { createFileRoute } from "@tanstack/react-router";
import { PrototypeDetailPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/prototypes/$prototypeId/")({
  component: PrototypeDetailRoute,
});

function PrototypeDetailRoute() {
  const { prototypeId } = Route.useParams();
  return <PrototypeDetailPage prototypeId={prototypeId} />;
}