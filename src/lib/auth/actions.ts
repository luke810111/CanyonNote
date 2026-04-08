"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthActionState } from "./types";

async function createSupabaseActionClient() {
  const cookieStore = await cookies();

  return createServerClient(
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
            // Ignore cookie writes in unsupported contexts.
          }
        },
      },
    }
  );
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "請輸入 Email 與密碼。" };
  }

  const supabase = await createSupabaseActionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect("/");
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();

  if (!email || !password || !displayName) {
    return { error: "請完整填寫 Email、密碼與顯示名稱。" };
  }

  if (displayName.toLowerCase() === "anonymous") {
    return { error: "此名稱不可使用，請選擇其他名稱。" };
  }

  if (displayName.length > 50) {
    return { error: "顯示名稱不得超過 50 個字。" };
  }

  const supabase = await createSupabaseActionClient();

  // Server-side uniqueness check (case-insensitive) before creating auth user
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .ilike("display_name", displayName)
    .limit(1);

  if (Array.isArray(existing) && existing.length > 0) {
    return { error: "此顯示名稱已被使用，請換一個名稱。" };
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // profiles 表由 on_auth_user_created trigger 自動建立，不需手動 insert

  redirect("/");
}

export async function logoutAction() {
  const supabase = await createSupabaseActionClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function sendOtpAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    return { error: "請輸入 Email。" };
  }

  const supabase = await createSupabaseActionClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });

  if (error) {
    return { error: error.message };
  }

  redirect(`/auth/verify?email=${encodeURIComponent(email)}`);
}

export async function verifyOtpAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const token = String(formData.get("token") ?? "").replace(/\s/g, "");

  if (!token || token.length < 6) {
    return { error: "請輸入驗證碼。" };
  }

  const supabase = await createSupabaseActionClient();
  const { error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error) {
    return { error: "驗證碼錯誤或已過期，請重新取得。" };
  }

  // Check if new user needs display_name setup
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
      redirect("/auth/setup-profile");
    }
  }

  redirect("/");
}

export async function updateDisplayNameAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const displayName = String(formData.get("display_name") ?? "").trim();

  if (!displayName || displayName.length === 0) {
    return { error: "請輸入顯示名稱。" };
  }

  if (displayName.length > 50) {
    return { error: "顯示名稱不得超過 50 個字。" };
  }

  const supabase = await createSupabaseActionClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  // Update user_metadata (for navbar display)
  const { error: metaError } = await supabase.auth.updateUser({
    data: { display_name: displayName },
  });

  if (metaError) {
    return { error: metaError.message };
  }

  // Update profiles table (for data queries)
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", user.id);

  if (profileError) {
    return { error: profileError.message };
  }

  redirect("/");
}
