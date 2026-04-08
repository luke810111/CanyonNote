import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getTripReportForEdit } from "@/lib/data/trips";
import ContributeForm from "@/components/contribute/ContributeForm";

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

  // Fetch trip report and canyons in parallel
  const [tripReport, { data: canyons }] = await Promise.all([
    getTripReportForEdit(id),
    supabase.from("canyons").select("id, slug, name, region, parking_lat, parking_lng, entry_lat, entry_lng, exit_lat, exit_lng").order("name"),
  ]);

  if (!tripReport) {
    notFound();
  }

  // Ownership check
  if (tripReport.created_by !== user.id) {
    redirect("/");
  }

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
          編輯 GPX
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#587155]">
          修改「{tripReport.canyon_name}」的探訪紀錄
        </p>

        <div className="mt-8">
          <ContributeForm
            canyons={canyons ?? []}
            mode="edit"
            initialData={tripReport}
          />
        </div>
      </section>
    </main>
  );
}
