"use client";

import { useState } from "react";

import type { TripReport } from "@/types/canyon";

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

interface TripReportListProps {
  trips: TripReport[];
  selectedTripId?: string;
  onSelect?: (tripId: string) => void;
  creatorNames?: Record<string, string | null>;
}

function formatKm(km: number | null): string {
  if (km === null) return "—";
  return `${km} km`;
}

function formatMeters(meters: number | null): string {
  if (meters === null) return "—";
  return `${meters} m`;
}

function getTotalDrop(trip: TripReport): number | null {
  if (trip.max_elevation === null || trip.min_elevation === null) return null;
  return trip.max_elevation - trip.min_elevation;
}

function getTripDays(trip: TripReport): number | null {
  if (trip.duration_min === null || trip.duration_min <= 1440) return null;
  return Math.ceil(trip.duration_min / 1440);
}

function getTripDateLabel(trip: TripReport): string {
  const days = getTripDays(trip);
  return days ? `${trip.trip_date} (${days}天)` : trip.trip_date;
}

function extractGpxName(gpxData: string | null): string | null {
  if (!gpxData) return null;
  const match = gpxData.match(/<trk>[\s\S]*?<name>([^<]+)<\/name>/)
    ?? gpxData.match(/<name>([^<]+)<\/name>/);
  return match?.[1]?.trim() || null;
}

function formatDifficulty(trip: TripReport): string {
  const parts = [
    trip.v_rating != null ? `V${trip.v_rating}` : null,
    trip.a_rating != null ? `A${trip.a_rating}` : null,
    trip.t_rating != null ? `${trip.t_rating}` : null,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" ") : "—";
}

function formatMin(min: number | null): string {
  if (min === null) return "—";
  if (min < 60) return `${min} 分`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m === 0 ? `${h} 小時` : `${h} 小時 ${m} 分`;
}

function computeTotalTime(trip: TripReport): number | null {
  if (trip.approach_time_min === null || trip.tour_time_min === null || trip.return_time_min === null) {
    return null;
  }
  return trip.approach_time_min + trip.tour_time_min + trip.return_time_min;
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

export default function TripReportList({ trips, selectedTripId, onSelect, creatorNames }: TripReportListProps) {
  const [openTripId, setOpenTripId] = useState<string | null>(trips[0]?.id ?? null);

  if (trips.length === 0) return null;

  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold text-[#1F331F]">探訪紀錄</h3>
      <div className="relative space-y-3 pl-3 before:absolute before:inset-y-0 before:left-0 before:w-px before:bg-[#D5DEC9] sm:pl-4">
        {trips.map((trip) => {
          const gpxName = extractGpxName(trip.gpx_data) ?? "GPX 軌跡";
          const isOpen = openTripId === trip.id;
          const totalDrop = formatMeters(getTotalDrop(trip));
          const totalTime = computeTotalTime(trip);
          const longestRappel = formatMeters(trip.longest_rappel_m);
          const rapsCount = trip.raps_count !== null ? `${trip.raps_count} 個` : "—";

          return (
            <div key={trip.id} className={`relative rounded-lg border p-4 ${
              selectedTripId === trip.id
                ? "border-l-[3px] border-l-[#FF6B35] border-[#C9D4BE] bg-[#FFFDF5]"
                : "border-[#D5DEC9] bg-[#FFFEF8]"
            }`}>
              <div className="absolute -left-4 top-5 h-2.5 w-2.5 rounded-full border-2 border-[#9EB89B] bg-white sm:-left-[1.125rem]" />

              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFEF8]"
                  onClick={() => onSelect?.(trip.id)}
                  aria-current={selectedTripId === trip.id ? "true" : undefined}
                  aria-label={`切換到 ${gpxName} GPX`}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="truncate text-base font-semibold text-[#1F331F]">{gpxName}</span>
                    <span className="text-xs text-[#678264]">
                      {getTripDateLabel(trip)}
                      {(() => {
                        const name = creatorNames?.[trip.created_by ?? ""] || null;
                        const display = name ?? "匿名";
                        return <> · {display}</>;
                      })()}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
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
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenTripId((current) => (current === trip.id ? null : trip.id));
                  }}
                  aria-expanded={isOpen}
                  aria-label={isOpen ? "收起 GPX 詳細資訊" : "展開 GPX 詳細資訊"}
                  className="flex shrink-0 items-center gap-1.5 rounded px-3 py-0.5 text-xs text-[#5D725B] transition-colors hover:bg-[#EEF4EA] hover:text-[#1D2B1D]"
                >
                  <span
                    style={{
                      display: "inline-block",
                      transition: "transform 0.3s ease-in-out",
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                      fontSize: "10px",
                    }}
                  >
                    ▲
                  </span>
                  <span className="font-medium tracking-wide">{isOpen ? "收起" : "展開"}</span>
                </button>
              </div>

              {isOpen && (
                <div className="mt-4 border-t border-[#E6EDE0] pt-4">
                  <div className="grid grid-cols-3 gap-2">
                    <StatItem label="難度" value={formatDifficulty(trip)} />
                    <StatItem label="垂降次數" value={rapsCount} />
                    <StatItem label="最長繩距" value={longestRappel} />
                    <StatItem label="接近" value={formatMin(trip.approach_time_min)} />
                    <StatItem label="溪內行程" value={formatMin(trip.tour_time_min)} />
                    <StatItem label="回程" value={formatMin(trip.return_time_min)} />
                    <StatItem label="總時間" value={formatMin(totalTime)} />
                    {trip.water_level && (
                      <div className="rounded-md border border-[#E6EDE0] bg-white px-3 py-2">
                        <div className="text-[11px] text-[#7A9077]">水位</div>
                        <div className="mt-1">
                          <span className={`rounded border px-2 py-0.5 text-xs ${WATER_COLORS[trip.water_level] ?? "bg-gray-50 text-gray-600 border-gray-200"}`}>
                            {WATER_LABELS[trip.water_level] ?? trip.water_level}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {trip.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-[#4E654D]">{trip.notes}</p>}

                  {trip.gpx_data && (
                    <div className="mt-4 flex justify-end border-t border-[#E6EDE0] pt-4">
                      <a
                        href={`/api/trips/${trip.id}/gpx`}
                        download
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D4BE] bg-white px-3 py-1.5 text-xs font-medium text-[#4E654D] transition-colors hover:bg-[#EEF4EA] hover:text-[#1F331F]"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        下載 GPX
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
