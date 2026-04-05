import { getExplorerRoutes } from "@/lib/data/explorer";
import ExplorerPage from "@/components/explorer/ExplorerPage";
import { createSupabaseServer } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const routes = await getExplorerRoutes();

  return (
    <ExplorerPage
      routes={routes}
      authUser={
        user
          ? {
              email: user.email ?? null,
              displayName:
                typeof user.user_metadata.display_name === "string"
                  ? user.user_metadata.display_name
                  : null,
            }
          : null
      }
    />
  );
}
