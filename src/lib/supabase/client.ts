import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReviewDatabase } from "@/lib/routes/schema";

export function createSupabaseClient() {
  // SSR 0.6 declares the older SDK generic order; normalize to the installed SDK.
  return createBrowserClient<ReviewDatabase>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ) as unknown as SupabaseClient<ReviewDatabase>;
}
