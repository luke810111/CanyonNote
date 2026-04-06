import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getUserTripReports } from "@/lib/data/trips";
import MyTripReportList from "@/components/profile/MyTripReportList";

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

  return (
    <main className="min-h-screen bg-[#F6F4EE] px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#162417]">我的 GPX</h1>
          <p className="text-sm text-[#587155]">管理你上傳的 GPX 探訪紀錄</p>
        </div>

        <MyTripReportList trips={trips} userId={user.id} />
      </div>
    </main>
  );
}
