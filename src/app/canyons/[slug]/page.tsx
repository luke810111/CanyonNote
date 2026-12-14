import type { Metadata } from "next";
import { notFound } from "next/navigation";

import CanyonDetailClient from "@/components/canyon/CanyonDetailClient";
import DetailHeader from "@/components/navigation/DetailHeader";
import { getCanyonBySlug, getProfileDisplayNames } from "@/lib/data/canyons";
import { getPublishedMediaByTripIds } from "@/lib/data/media";
import { createSupabaseServer } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ trip?: string | string[] }>;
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

export default async function CanyonDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { trip } = await searchParams;
  const supabase = await createSupabaseServer();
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
  const creatorNames = await getProfileDisplayNames(creatorIds);
  const mediaByTripId = await getPublishedMediaByTripIds(trips.map((t) => t.id));
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F4EE] text-[#1D2B1D]">
      <DetailHeader
        authUser={
          user
            ? {
                email: user.email ?? null,
                displayName:
                  typeof user.user_metadata.display_name === "string"
                    ? user.user_metadata.display_name
                    : null,
              }
            : null
        }
      />

      <main className="mx-auto w-full max-w-[1800px] px-0 pb-10 md:px-6">
        <CanyonDetailClient
          initialTripId={typeof trip === "string" ? trip : undefined}
          trips={trips}
          creatorNames={creatorNames}
          mediaByTripId={mediaByTripId}
          waypoints={canyon.canyon_waypoints.map((w) => ({
            id: w.id,
            lat: w.lat,
            lng: w.lng,
            type: w.type,
            name: w.name,
            description: w.description,
            elevation: w.elevation,
            created_by: w.created_by,
          }))}
          canyon={{
            id: canyon.id,
            slug: canyon.slug,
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
          currentUserId={user?.id ?? null}
        />
      </main>
    </div>
  );
}
