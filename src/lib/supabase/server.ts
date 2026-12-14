import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { ReviewDatabase } from "@/lib/routes/schema";

export async function createSupabaseServer() {
  const cookieStore = await cookies();
  // SSR 0.6 declares the older SDK generic order; normalize to the installed SDK.
  return createServerClient<ReviewDatabase>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component — can't set cookies, ignore
          }
        },
      },
    }
  ) as unknown as SupabaseClient<ReviewDatabase>;
}

/**
 * Creates a Supabase client without cookie-based auth.
 * Use this ONLY inside unstable_cache() where cookies() is forbidden.
 * This client uses the anon key and is suitable for public read-only queries.
 */
export function createSupabasePublic() {
  return createClient<ReviewDatabase>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
