"use client";

import Link from "next/link";
import type { ExplorerRoute } from "@/types/canyon";

interface CardOverviewGridProps {
  routes: ExplorerRoute[];
  searchQuery: string;
  onClearSearch: () => void;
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
        const vRating = trip?.v_rating ?? null;
        const aRating = trip?.a_rating ?? null;
        const tRating = trip?.t_rating ?? null;
        const distance = trip?.distance_km ?? null;
        const totalDrop =
          trip?.max_elevation !== null &&
          trip?.max_elevation !== undefined &&
          trip?.min_elevation !== null &&
          trip?.min_elevation !== undefined
            ? Math.round(trip.max_elevation - trip.min_elevation)
            : null;

        const difficultyParts = [
          vRating !== null ? `V${vRating}` : null,
          aRating !== null ? `A${aRating}` : null,
          tRating !== null ? tRating : null,
        ].filter(Boolean);
        const difficultyBadge = difficultyParts.length > 0 ? difficultyParts.join(" ") : null;

        return (
          <Link
            key={route.id}
            href={`/canyons/${route.slug}`}
            className="group overflow-hidden rounded-2xl border border-[#D2D9C8] bg-[#FFFDF7] shadow-sm transition-shadow hover:shadow-md"
          >
            {/* Header band */}
            <div className="flex h-16 items-end bg-[#DCE7D3] px-4 pb-3">
              <span className="text-xs font-medium tracking-wide text-[#3E4E3D]">{route.region}</span>
            </div>

            {/* Content */}
            <div className="space-y-3 px-4 py-4">
              <div className="flex items-center gap-2">
                <h2 className="line-clamp-2 text-base font-semibold text-[#1F331F] transition-colors group-hover:text-[#2A5228]">
                  {route.name}
                </h2>
                {difficultyBadge && (
                  <span className="shrink-0 rounded-full border border-[#3E4E3D] px-2 py-0.5 text-xs font-medium text-[#3E4E3D]">
                    {difficultyBadge}
                  </span>
                )}
              </div>

              {/* Stats row */}
              <div className="flex gap-4 text-sm text-[#3E4E3D]">
                <span title="推薦指數">
                  ⭐ {rating !== null ? `${rating}/5` : "—"}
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
