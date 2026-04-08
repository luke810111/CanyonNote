import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getUserTripReports } from "@/lib/data/trips";
import MyTripReportList from "@/components/profile/MyTripReportList";
import EditDisplayNameForm from "@/components/profile/EditDisplayNameForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createSupabaseServer();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch user's trip reports
  const trips = await getUserTripReports(user.id);

  const displayName = (user.user_metadata?.display_name as string | undefined) ?? "Anonymous";

  return (
    <main className="min-h-screen bg-[#F6F4EE]">
      {/* 頂部導覽列 */}
      <header className="border-b border-[#D7DDCF] bg-[#FBFAF6] px-6 py-4">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-sm text-[#587155] transition hover:text-[#162417]"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            返回首頁
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">

        {/* 個人資料 */}
        <div className="rounded-[24px] border border-[#D7DDCF] bg-[#FBFAF6] p-6">
          <h2 className="mb-4 text-sm font-medium tracking-[0.12em] text-[#587155] uppercase">個人資料</h2>
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-xs text-[#9DB69A]">Email</p>
              <p className="text-sm text-[#1F331F]">{user.email}</p>
            </div>
            <div>
              <p className="mb-2 text-xs text-[#9DB69A]">顯示名稱</p>
              <EditDisplayNameForm currentName={displayName} />
            </div>
          </div>
        </div>

        {/* 我的探訪紀錄 */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#162417]">我的探訪紀錄</h1>
          <p className="text-sm text-[#587155]">管理你上傳的 GPX 探訪紀錄</p>
        </div>

        <MyTripReportList trips={trips} userId={user.id} />
      </div>
    </main>
  );
}
