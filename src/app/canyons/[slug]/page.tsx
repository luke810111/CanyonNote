import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import RouteMapWithChart from "@/components/RouteMapWithChart";
import CanyonSummaryFacts from "@/components/canyon/CanyonSummaryFacts";
import TripReportList from "@/components/canyon/TripReportList";
import { getCanyonBySlug } from "@/lib/data/canyons";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const canyon = await getCanyonBySlug(slug);

  if (!canyon) {
    return {
      title: "找不到溪谷路線",
      description: "此溪谷路線不存在或尚未建立資料。",
    };
  }

  const locationParts = [canyon.region, canyon.river_system].filter(Boolean);
  const tripCount = canyon.trip_reports?.length ?? 0;
  const description = [
    locationParts.join(" · "),
    tripCount > 0 ? `${tripCount} 筆探訪紀錄` : null,
    "查看 GPX 軌跡與地形資訊",
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    title: canyon.name,
    description,
    openGraph: {
      title: `${canyon.name} | 建德筆記 CanyonNote`,
      description,
      url: `https://canyonnote.com/canyons/${slug}`,
    },
  };
}

export default async function CanyonDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const canyon = await getCanyonBySlug(slug);

  if (!canyon) {
    notFound();
  }

  const trips = [...canyon.trip_reports].sort(
    (a, b) => new Date(b.trip_date).getTime() - new Date(a.trip_date).getTime(),
  );

  const latestTrip = trips[0];

  const hasMap = Boolean(latestTrip?.gpx_data);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F4EE] text-[#1D2B1D]">
      <header className="border-b border-[#2A3A2A] bg-[#162417] px-6 py-4 text-[#F2F7EF]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <h1 className="text-lg font-semibold md:text-xl">建德筆記 CanyonNote</h1>
          <Link
            href="/"
            className="rounded-md border border-[#9DB69A] px-3 py-1.5 text-sm text-[#E7F2E4] transition hover:bg-[#1F3220]"
          >
            ← 回路線列表
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-0 pb-10 md:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8 md:pt-6">

          {/* LEFT: Map */}
          {hasMap && (
            <div className="min-w-0 w-full md:w-3/5 md:sticky md:top-4">
              <div className="h-[60vh] w-full overflow-hidden rounded-xl border border-[#C9D4BE]">
                <RouteMapWithChart
                  gpxData={latestTrip!.gpx_data!}
                  color="#FF6B35"
                  waypoints={canyon.canyon_waypoints.map(w => ({
                    id: w.id,
                    lat: w.lat,
                    lng: w.lng,
                    type: w.type,
                    name: w.name,
                  }))}
                />
              </div>
            </div>
          )}

          {/* RIGHT: Summary facts + canyon info */}
          <div className={`min-w-0 flex w-full flex-col gap-4 px-4 md:px-0 ${hasMap ? "md:w-2/5" : ""}`}>
            <div>
              <h2 className="text-3xl font-bold text-[#1F331F]">{canyon.name}</h2>
              <div className="mt-1 flex flex-wrap gap-2 text-sm text-[#4E654D]">
                <span>{canyon.region}</span>
                {canyon.river_system && <span>· {canyon.river_system}</span>}
              </div>
              {canyon.description && (
                <p className="mt-2 text-sm text-[#4E654D]">{canyon.description}</p>
              )}
            </div>

            {/* Summary facts panel */}
            <CanyonSummaryFacts
              facts={canyon.summary_facts}
            />

            {/* Coordinates */}
            <div className="min-w-0 rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] p-4">
              <h3 className="mb-2 text-sm font-semibold text-[#678264]">位置資訊</h3>
              <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
                {canyon.parking_lat != null && canyon.parking_lng != null ? (
                  <div className="min-w-0">
                    <p className="text-[#678264]">停車場</p>
                    <p className="break-all font-mono text-xs">
                      {canyon.parking_lat.toFixed(5)}, {canyon.parking_lng.toFixed(5)}
                    </p>
                  </div>
                ) : null}
                {canyon.entry_lat != null && canyon.entry_lng != null ? (
                  <div className="min-w-0">
                    <p className="text-[#678264]">入溪點</p>
                    <p className="break-all font-mono text-xs">
                      {canyon.entry_lat.toFixed(5)}, {canyon.entry_lng.toFixed(5)}
                    </p>
                  </div>
                ) : null}
                {canyon.exit_lat != null && canyon.exit_lng != null ? (
                  <div className="min-w-0">
                    <p className="text-[#678264]">出溪點</p>
                    <p className="break-all font-mono text-xs">
                      {canyon.exit_lat.toFixed(5)}, {canyon.exit_lng.toFixed(5)}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Trip reports */}
            <TripReportList trips={trips} />
          </div>
        </div>
      </main>
    </div>
  );
}
