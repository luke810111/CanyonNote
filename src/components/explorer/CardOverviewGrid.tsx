"use client";

import Link from "next/link";
import type { ExplorerRoute } from "@/types/canyon";
import { activityLabel, formatTripDifficulty } from "@/lib/trips/activity";

interface CardOverviewGridProps {
  routes: ExplorerRoute[];
  searchQuery: string;
  onClearSearch: () => void;
}

/** Render a tiny SVG polyline from simplified_track [[lat,lng],...] */
function TrackMinimap({ track }: { track: [number, number][] | null | undefined }) {
  if (!track || track.length < 2) {
    return (
      <div className="flex h-full w-full items-center justify-center text-[10px] text-[#A8BEA5]">
        無軌跡
      </div>
    );
  }

  const lats = track.map((p) => p[0]);
  const lngs = track.map((p) => p[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latRange = maxLat - minLat || 0.001;
  const lngRange = maxLng - minLng || 0.001;

  const W = 200;
  const H = 120;
  const PAD = 12;

  const points = track
    .map((p) => {
      const x = PAD + ((p[1] - minLng) / lngRange) * (W - PAD * 2);
      // SVG y-axis is inverted vs latitude
      const y = PAD + ((maxLat - p[0]) / latRange) * (H - PAD * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="#4E8C5A"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      {/* Entry dot */}
      {(() => {
        const first = track[0];
        const x = PAD + ((first[1] - minLng) / lngRange) * (W - PAD * 2);
        const y = PAD + ((maxLat - first[0]) / latRange) * (H - PAD * 2);
        return <circle cx={x} cy={y} r="4" fill="#4E8C5A" opacity="0.9" />;
      })()}
      {/* Exit dot */}
      {(() => {
        const last = track[track.length - 1];
        const x = PAD + ((last[1] - minLng) / lngRange) * (W - PAD * 2);
        const y = PAD + ((maxLat - last[0]) / latRange) * (H - PAD * 2);
        return <circle cx={x} cy={y} r="4" fill="#D96B3A" opacity="0.9" />;
      })()}
    </svg>
  );
}

export default function CardOverviewGrid({ routes, searchQuery, onClearSearch }: CardOverviewGridProps) {
  if (routes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-[#3E4E3D]">找不到符合條件的溪谷</p>
        {searchQuery && (
          <button
            onClick={onClearSearch}
            className="rounded-full border border-[#3B5237] bg-[#203120] px-4 py-2 text-sm text-[#F2F7EF] hover:bg-[#2A4228] transition-colors"
          >
            清除搜尋
          </button>
        )}
      </div>
    );
  }

  return (
    <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {routes.map((route) => {
        const trip = route.default_trip;
        const rating = trip?.rating ?? null;
        const distance = trip?.distance_km ?? null;
        const totalDrop =
          trip?.max_elevation !== null &&
          trip?.max_elevation !== undefined &&
          trip?.min_elevation !== null &&
          trip?.min_elevation !== undefined
            ? Math.round(trip.max_elevation - trip.min_elevation)
            : null;

        const difficultyBadge = trip ? formatTripDifficulty(trip) : "未評級";

        return (
          <Link
            key={route.id}
            href={`/canyons/${route.slug}${trip ? `?trip=${trip.id}` : ""}`}
            className="group overflow-hidden rounded-2xl border border-[#D2D9C8] bg-[#FFFDF7] shadow-sm transition-shadow hover:shadow-md"
          >
            {/* Track minimap */}
            <div className="h-28 w-full overflow-hidden bg-[#EEF4EA]">
              <TrackMinimap track={trip?.simplified_track} />
            </div>

            {/* Content */}
            <div className="space-y-3 px-4 py-3">
              {/* Region + Name row */}
              <div className="flex items-start gap-2">
                <span className="shrink-0 rounded-full bg-[#DCE7D3] px-2 py-0.5 text-xs font-medium text-[#3E4E3D]">
                  {route.region}
                </span>
                <h2 className="min-w-0 line-clamp-2 text-base font-semibold text-[#1F331F] transition-colors group-hover:text-[#2A5228]">
                  {route.name}
                </h2>
                {rating !== null && (
                  <span className="ml-auto shrink-0 rounded-full border border-[#3E4E3D] px-2 py-0.5 text-xs font-medium text-[#3E4E3D]">
                    ⭐ {rating}/5
                  </span>
                )}
              </div>

              {/* Stats row */}
              <p className="text-xs text-[#4E654D]">
                活動：{[...new Set(route.trip_reports.map((report) => activityLabel(report.activity_type)))].join("／")}
                {trip && <span className="ml-2">預覽：{activityLabel(trip.activity_type)} · {trip.trip_date}</span>}
              </p>
              <div className="flex gap-4 text-sm text-[#3E4E3D]">
                <span title="難度">
                  🪢 {difficultyBadge ?? "—"}
                </span>
                <span title="總落差">
                  ↕ {totalDrop !== null ? `${totalDrop} m` : "—"}
                </span>
                <span title="距離">
                  ↔ {distance !== null ? `${distance.toFixed(1)} km` : "—"}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
