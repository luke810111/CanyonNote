import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import ContributeForm from "@/components/contribute/ContributeForm";

export const metadata: Metadata = {
  title: "投稿路線紀錄",
};

export default async function ContributePage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: canyons } = await supabase
    .from("canyons")
    .select("id, slug, name, region, parking_lat, parking_lng, entry_lat, entry_lng, exit_lat, exit_lng")
    .order("name");

  return (
    <main className="min-h-screen bg-[#F6F4EE] text-[#1F331F]">
      <header className="border-b border-[#233223] bg-[#162417] px-6 py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Link
            href="/"
            className="text-sm font-semibold tracking-[0.08em] uppercase text-[#F6F4EE]"
          >
            CanyonNote
          </Link>
          <Link
            href="/"
            className="text-sm text-[#9DB69A] transition hover:text-[#F6F4EE]"
          >
            返回首頁
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-2xl px-6 py-12">
        <p className="text-sm font-medium tracking-[0.2em] uppercase text-[#587155]">
          Trip Report
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-[#162417]">
          投稿探訪紀錄
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#587155]">
          分享你的溪降 GPX 軌跡與探訪紀錄，讓更多人受益。
        </p>

        <div className="mt-8">
          <ContributeForm canyons={canyons ?? []} />
        </div>
      </section>
    </main>
  );
}
