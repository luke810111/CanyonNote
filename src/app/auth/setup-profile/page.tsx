import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import SetupProfileForm from "./SetupProfileForm";

export const metadata: Metadata = {
  title: "設定顯示名稱",
};

export default async function SetupProfilePage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // If user already has a real display_name, skip this page
  const { data: profileData } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .limit(1);

  const profiles = profileData as Array<{ display_name: string | null }> | null;
  const displayName = profiles?.[0]?.display_name ?? "Anonymous";

  if (displayName !== "Anonymous") {
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-[#F6F4EE] text-[#1F331F]">
      <header className="border-b border-[#233223] bg-[#162417] px-6 py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold tracking-[0.08em] text-[#F6F4EE] uppercase">
            CanyonNote
          </Link>
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-6xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#D7DDCF] bg-[#FBFAF6] p-8 shadow-[0_24px_80px_rgba(22,36,23,0.08)]">
          <p className="text-sm font-medium tracking-[0.2em] text-[#587155] uppercase">歡迎加入</p>
          <h1 className="mt-3 text-3xl font-semibold text-[#162417]">設定顯示名稱</h1>
          <p className="mt-3 text-sm leading-6 text-[#587155]">
            請設定你在 CanyonNote 上的顯示名稱，這將顯示在你的投稿紀錄旁。
          </p>

          <div className="mt-8">
            <SetupProfileForm />
          </div>
        </div>
      </section>
    </main>
  );
}
