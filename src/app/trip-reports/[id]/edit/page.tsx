import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getTripReportForEdit } from "@/lib/data/trips";
import ContributeForm from "@/components/contribute/ContributeForm";
import { getUserTripReports } from "@/lib/data/trips";

export const dynamic = "force-dynamic";

interface EditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditTripReportPage({ params }: EditPageProps) {
  const { id } = await params;
  const supabase = await createSupabaseServer();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch trip report
  const tripReport = await getTripReportForEdit(id);

  if (!tripReport) {
    notFound();
  }

  // Ownership check
  if (tripReport.created_by !== user.id) {
    redirect("/");
  }

  // Fetch canyons for the form
  const { data: canyons } = await supabase
    .from("canyons")
    .select("id, slug, name")
    .order("name");

  return (
    <main className="min-h-screen bg-[#F6F4EE] px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#162417]">編輯投稿</h1>
          <p className="text-sm text-[#587155]">
            修改「{tripReport.canyon_name}」的探訪紀錄
          </p>
        </div>

        <ContributeForm
          canyons={canyons ?? []}
          mode="edit"
          initialData={tripReport}
        />
      </div>
    </main>
  );
}
