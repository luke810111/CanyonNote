import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { computeSummaryFacts } from "@/lib/data/canyons";
import CanyonDetailClient from "@/components/canyon/CanyonDetailClient";
import type { CanyonDetail } from "@/types/canyon";

export const dynamic = "force-dynamic";
export const metadata = { title: "私人路線預覽", robots: { index: false, follow: false } };

export default async function PrivateRoutePreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  const { data: admin } = await supabase.rpc("is_route_admin");
  const { data, error } = await supabase.from("canyons")
    .select("*, trip_reports(*), canyon_waypoints(*)").eq("id", id).single();
  if (error || !data || (!admin && data.created_by !== user.id)) notFound();
  const canyon = data as unknown as CanyonDetail;
  const trips = [...canyon.trip_reports].sort((a, b) => b.trip_date.localeCompare(a.trip_date));
  return (
    <main className="mx-auto w-full max-w-[1800px] space-y-4 px-4 py-6">
      <Link href={admin ? "/admin/routes" : "/profile"} className="text-sm underline">返回{admin ? "路線管理" : "我的紀錄"}</Link>
      <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
        {data.review_status === "pending" ? "待確認路線 · 尚未公開，僅投稿者與管理員可查看。" : "私人預覽"}
      </p>
      <CanyonDetailClient canyon={{ ...canyon, summary_facts: computeSummaryFacts(trips) }}
        trips={trips} waypoints={canyon.canyon_waypoints} currentUserId={user.id}
        creatorNames={{}} mediaByTripId={{}} />
    </main>
  );
}
