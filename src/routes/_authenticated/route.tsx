import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ForgeProvider } from "@/store/forge-store";
import { PrototypeProvider } from "@/store/prototype-store";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  return (
    <ForgeProvider userId={user.id}>
      <PrototypeProvider userId={user.id}>
        <Outlet />
      </PrototypeProvider>
    </ForgeProvider>
  );
}
