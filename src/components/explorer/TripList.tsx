"use client";

import { useState } from "react";

import { computeTotalTime } from "@/lib/explorer/helpers";
import type { ExplorerTripReport } from "@/types/canyon";

const WATER_LABELS: Record<string, string> = {
  dry: "乾旱",
  low: "低水",
  normal: "正常",
  high: "高水",
  crazy: "洪水",
};

const WATER_COLORS: Record<string, string> = {
  dry: "bg-yellow-50 text-yellow-700 border-yellow-200",
  low: "bg-blue-50 text-blue-600 border-blue-200",
  normal: "bg-green-50 text-green-700 border-green-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  crazy: "bg-red-50 text-red-700 border-red-200",
};

function formatMin(min: number | null): string {
  if (min === null) return "—";
  if (min < 60) return `${min} 分`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m === 0 ? `${h} 小時` : `${h} 小時 ${m} 分`;
}

function formatCoord(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null) return "—";
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function formatKm(km: number | null): string {
  if (km === null) return "—";
  return `${km} km`;
}

function formatMeters(meters: number | null): string {
  if (meters === null) return "—";
  return `${meters} m`;
}

function getTotalDrop(trip: ExplorerTripReport): number | null {
  if (trip.max_elevation === null || trip.min_elevation === null) return null;
  return trip.max_elevation - trip.min_elevation;
}

function getTripDays(trip: ExplorerTripReport): number | null {
  if (trip.duration_min === null || trip.duration_min <= 1440) return null;
  return Math.ceil(trip.duration_min / 1440);
}

function getTripDateLabel(trip: ExplorerTripReport): string {
  const days = getTripDays(trip);
  return days ? `${trip.trip_date} (${days}天)` : trip.trip_date;
}

function extractGpxName(gpxData: string | null | undefined): string | null {
  if (!gpxData) return null;
  const match = gpxData.match(/<trk>[\s\S]*?<name>([^<]+)<\/name>/)
    ?? gpxData.match(/<name>([^<]+)<\/name>/);
  return match?.[1]?.trim() || null;
}

function formatDifficulty(trip: ExplorerTripReport): string {
  const vatParts = [
    trip.v_rating != null ? `V${trip.v_rating}` : null,
    trip.a_rating != null ? `A${trip.a_rating}` : null,
    trip.t_rating != null ? `${trip.t_rating}` : null,
  ].filter(Boolean);

  return vatParts.length > 0 ? vatParts.join(" ") : "—";
}

function formatRecommendation(rating: number | null): string {
  return rating !== null ? `${rating} / 5` : "—";
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[#E6EDE0] bg-white px-3 py-2">
      <div className="text-[11px] text-[#7A9077]">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-[#1F331F]">{value}</div>
    </div>
  );
}

interface TripListProps {
  trips: ExplorerTripReport[];
  selectedTripId: string | null;
  onSelect: (tripId: string) => void;
}

export default function TripList({ trips, selectedTripId, onSelect }: TripListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (trips.length === 0) {
    return <p className="px-1 text-sm text-[#9EB89B]">無探訪紀錄</p>;
  }

  return (
    <div className="flex flex-col gap-2 pt-1 select-text">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9EB89B]">探訪紀錄</h4>
      {trips.map((trip) => {
        const isSelected = trip.id === selectedTripId;
        const isExpanded = trip.id === expandedId;
        const totalTime = computeTotalTime(trip);
        const gpxName = extractGpxName(trip.gpx_data) ?? "GPX 軌跡";
        const rating = trip.rating !== null ? `${trip.rating} ★` : "—";
        const totalDrop = formatMeters(getTotalDrop(trip));
        const longestRappel = formatMeters(trip.longest_rappel_m);
        const rapsCount = trip.raps_count !== null ? `${trip.raps_count} 個` : "—";

        return (
          <div
            key={trip.id}
            className={`rounded-lg border transition-all ${
              isSelected
                ? "border-[#FF6B35] bg-[#FFF6F0]"
                : "border-[#D5DEC9] bg-[#FFFEF8] hover:border-[#9DB69A]"
            }`}
          >
            <div className="px-3 py-3">
              <div className="flex items-start justify-between gap-3">
                <div
                  className="min-w-0 flex-1 cursor-pointer"
                  onClick={() => onSelect(trip.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(trip.id);
                    }
                  }}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="truncate text-sm font-semibold text-[#1D2B1D]">{gpxName}</span>
                    <span className="text-xs text-[#678264]">
                      {getTripDateLabel(trip)}
                      {" · "}
                      {trip.creator_display_name ?? "匿名"}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-full border border-[#D5DEC9] bg-white px-2.5 py-1 text-xs text-[#4E654D]">
                      總落差 {totalDrop}
                    </span>
                    <span className="rounded-full border border-[#D5DEC9] bg-white px-2.5 py-1 text-xs text-[#4E654D]">
                      距離 {formatKm(trip.distance_km)}
                    </span>
                    <span className="rounded-full border border-[#D5DEC9] bg-white px-2.5 py-1 text-xs text-[#4E654D]">
                      推薦 {formatRecommendation(trip.rating)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-[#678264]">
                    <span>❤️</span>
                    <span>{trip.like_count}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedId((current) => (current === trip.id ? null : trip.id));
                    }}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? "收起 GPX 詳細資訊" : "展開 GPX 詳細資訊"}
                    className="flex items-center gap-1.5 rounded px-3 py-0.5 text-xs text-[#5D725B] transition-colors hover:bg-[#EEF4EA] hover:text-[#1D2B1D]"
                  >
                    <span
                      style={{
                        display: "inline-block",
                        transition: "transform 0.3s ease-in-out",
                        transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                        fontSize: "10px",
                      }}
                    >
                      ▲
                    </span>
                    <span className="font-medium tracking-wide">{isExpanded ? "收起" : "展開"}</span>
                  </button>
                </div>
              </div>
            </div>

            {isExpanded && (
              <div className="space-y-4 border-t border-[#E6EDE0] px-3 py-3 text-xs text-[#4E654D]">
                <div className="grid grid-cols-2 gap-2">
                  <StatItem label="難度" value={formatDifficulty(trip)} />
                  <StatItem label="推薦" value={rating} />
                  <StatItem label="垂降次數" value={rapsCount} />
                  <StatItem label="最長繩距" value={longestRappel} />
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {trip.approach_time_min != null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#678264]">接近</span>
                      <span>{formatMin(trip.approach_time_min)}</span>
                    </div>
                  )}
                  {trip.tour_time_min != null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#678264]">溪內</span>
                      <span>{formatMin(trip.tour_time_min)}</span>
                    </div>
                  )}
                  {trip.return_time_min != null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#678264]">回程</span>
                      <span>{formatMin(trip.return_time_min)}</span>
                    </div>
                  )}
                  {totalTime != null && (
                    <div className="flex justify-between gap-2 font-medium">
                      <span className="text-[#678264]">總時間</span>
                      <span>{formatMin(totalTime)}</span>
                    </div>
                  )}
                </div>

                {trip.water_level && (
                  <div>
                    <span className={`rounded border px-2 py-0.5 text-xs ${WATER_COLORS[trip.water_level] ?? "bg-gray-50 text-gray-600 border-gray-200"}`}>
                      {WATER_LABELS[trip.water_level] ?? trip.water_level}
                    </span>
                  </div>
                )}

                <div className="space-y-2 border-t border-[#E6EDE0] pt-3">
                  <div>
                    <p className="mb-0.5 text-[#678264]">停車場</p>
                    <p className="font-mono">{formatCoord(trip.parking_lat, trip.parking_lng)}</p>
                  </div>
                  <div>
                    <p className="mb-0.5 text-[#678264]">入溪點</p>
                    <p className="font-mono">{formatCoord(trip.entry_lat, trip.entry_lng)}</p>
                  </div>
                  <div>
                    <p className="mb-0.5 text-[#678264]">出溪點</p>
                    <p className="font-mono">{formatCoord(trip.exit_lat, trip.exit_lng)}</p>
                  </div>
                </div>

                {trip.notes && (
                  <div className="space-y-1 border-t border-[#E6EDE0] pt-3">
                    <p className="text-[#678264]">GPX 備註</p>
                    <p className="whitespace-pre-wrap text-sm text-[#4E654D]">{trip.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
