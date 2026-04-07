import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database.types";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // No code = invalid/broken link
  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=invalid-link`);
  }

  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Ignore in non-writable contexts (Server Components)
          }
        },
      },
    }
  );

  // Exchange PKCE code for session
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    return NextResponse.redirect(`${origin}/auth/login?error=link-expired`);
  }

  // Check if new user needs to set display_name
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profileData } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .limit(1);

    const profiles = profileData as Array<{ display_name: string | null }> | null;
    const displayName = profiles?.[0]?.display_name ?? "Anonymous";

    if (displayName === "Anonymous") {
      return NextResponse.redirect(`${origin}/auth/setup-profile`);
    }
  }

  return NextResponse.redirect(`${origin}/`);
}
