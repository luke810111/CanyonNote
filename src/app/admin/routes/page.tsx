import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import RouteNameForm from "@/components/routes/RouteNameForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "路線名稱管理", robots: { index: false, follow: false } };

export default async function RouteAdministrationPage() {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  const { data: admin, error: adminError } = await supabase.rpc("is_route_admin");
  if (adminError || !admin) notFound();

  const { data, error } = await supabase.from("canyons")
    .select("id, slug, name, region, review_status, created_at, trip_reports(id, trip_date)")
    .order("created_at");
  if (error) throw error;
  const routes = data ?? [];
  const pending = routes.filter((route) => route.review_status === "pending");
  const approved = routes.filter((route) => route.review_status === "approved");

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <Link href="/" className="text-sm underline">返回首頁</Link>
      <h1 className="text-2xl font-bold">路線名稱管理</h1>
      <p className="text-sm text-[#587155]">確認前不公開。改名不會改變網址或原始 GPX；歸入現有路線會公開所屬紀錄。</p>
      {[{ title: `待確認新路線 ${pending.length} 筆`, items: pending },
        { title: "已確認路線（可再次改名）", items: approved }].map((section) => (
        <section key={section.title} className="space-y-4">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          {section.items.length === 0 && <p className="text-sm">目前沒有待處理項目。</p>}
          {section.items.map((route) => (
            <article key={route.id} className="rounded-2xl border border-[#D7DDCF] bg-[#FBFAF6] p-5">
              <h3 className="font-semibold">{route.name} · {route.region}</h3>
              <p className="mt-1 text-xs">{route.review_status === "pending" ? "建議名稱 · 尚未公開" : "正式名稱"}</p>
              <Link href={route.review_status === "pending" ? `/profile/routes/${route.id}` : `/canyons/${route.slug}`}
                className="mt-2 inline-block text-sm underline">查看地圖與探訪紀錄</Link>
              <RouteNameForm route={route} destinations={approved} />
            </article>
          ))}
        </section>
      ))}
    </main>
  );
}
