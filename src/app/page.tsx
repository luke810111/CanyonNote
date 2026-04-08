import { unstable_cache } from "next/cache";
import { getExplorerRoutes } from "@/lib/data/explorer";
import ExplorerPage from "@/components/explorer/ExplorerPage";
import { createSupabasePublic, createSupabaseServer } from "@/lib/supabase/server";

const getMemberCount = unstable_cache(
  async (): Promise<number> => {
    const supabase = createSupabasePublic();
    const { count } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true });
    return count ?? 0;
  },
  ["member-count"],
  { revalidate: 60, tags: ["member-count"] }
);

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string }>;
}) {
  const supabase = await createSupabaseServer();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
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
      initialViewMode={resolvedSearchParams?.view === "cards" ? "cards" : "map"}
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
