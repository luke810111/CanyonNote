import { getExplorerRoutes } from "@/lib/data/explorer";
import ExplorerPage from "@/components/explorer/ExplorerPage";
import { createSupabaseServer } from "@/lib/supabase/server";

async function getMemberCount(): Promise<number> {
  const supabase = await createSupabaseServer();
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true });
  return count ?? 0;
}

export default async function Home() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [routes, memberCount] = await Promise.all([
    getExplorerRoutes(),
    getMemberCount(),
  ]);

  return (
    <ExplorerPage
      routes={routes}
      memberCount={memberCount}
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
