import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import CanyonDetailClient from "@/components/canyon/CanyonDetailClient";
import { getCanyonBySlug, getProfileDisplayNames } from "@/lib/data/canyons";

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

  // Collect unique creator IDs and fetch display names
  const creatorIds = [
    ...new Set(
      canyon.trip_reports
        .map((t) => t.created_by)
        .filter((id): id is string => id !== null)
    ),
  ];
  const creatorNamesMap = await getProfileDisplayNames(creatorIds);
  const creatorNames: Record<string, string | null> = {};
  for (const [id, name] of creatorNamesMap) {
    creatorNames[id] = name;
  }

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
        <CanyonDetailClient
          trips={trips}
          creatorNames={creatorNames}
          waypoints={canyon.canyon_waypoints.map((w) => ({
            id: w.id,
            lat: w.lat,
            lng: w.lng,
            type: w.type,
            name: w.name,
          }))}
          canyon={{
            name: canyon.name,
            region: canyon.region,
            river_system: canyon.river_system,
            description: canyon.description,
            summary_facts: canyon.summary_facts,
            parking_lat: canyon.parking_lat,
            parking_lng: canyon.parking_lng,
            entry_lat: canyon.entry_lat,
            entry_lng: canyon.entry_lng,
            exit_lat: canyon.exit_lat,
            exit_lng: canyon.exit_lng,
          }}
        />
      </main>
    </div>
  );
}
