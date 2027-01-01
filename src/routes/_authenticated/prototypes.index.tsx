import { createFileRoute } from "@tanstack/react-router";
import { PrototypesPage } from "@/components/PrototypeWorkspace";

export const Route = createFileRoute("/_authenticated/prototypes/")({
  component: PrototypesPage,
});