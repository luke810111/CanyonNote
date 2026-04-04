"use client";

import { useState, useEffect } from "react";
import type { ExplorerTripReport } from "@/types/canyon";
import { computeTotalTime } from "@/lib/explorer/helpers";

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

interface TripListProps {
  trips: ExplorerTripReport[];
  selectedTripId: string | null;
  onSelect: (tripId: string) => void;
}

export default function TripList({ trips, selectedTripId, onSelect }: TripListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(selectedTripId);

  useEffect(() => {
    setExpandedId(selectedTripId);
  }, [selectedTripId]);

  if (trips.length === 0) {
    return <p className="text-sm text-[#9EB89B] px-1">無探訪紀錄</p>;
  }

  return (
    <div className="flex flex-col gap-2 pt-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9EB89B]">探訪紀錄</h4>
      {trips.map((trip) => {
        const isSelected = trip.id === selectedTripId;
        const isExpanded = trip.id === expandedId;
        const vatParts = [
          trip.v_rating != null ? `V${trip.v_rating}` : null,
          trip.a_rating != null ? `A${trip.a_rating}` : null,
          trip.t_rating != null ? `T${trip.t_rating}` : null,
        ].filter(Boolean);
        const vatStr = vatParts.length > 0 ? vatParts.join(" ") : null;
        const totalTime = computeTotalTime(trip);

        return (
          <div
            key={trip.id}
            className={`rounded-lg border transition-all ${
              isSelected
                ? "border-[#FF6B35] bg-[#FFF6F0]"
                : "border-[#D5DEC9] bg-[#FFFEF8] hover:border-[#9DB69A]"
            }`}
          >
            {/* Card header — always visible */}
            <button
              className="w-full text-left px-3 py-2.5"
              onClick={() => {
                onSelect(trip.id);
                setExpandedId(isExpanded ? null : trip.id);
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#1D2B1D]">{trip.trip_date}</span>
                <span className="text-xs text-[#678264] flex items-center gap-1">
                  <span>❤️</span>
                  <span>{trip.like_count}</span>
                </span>
              </div>
              {vatStr && (
                <div className="mt-0.5 text-xs text-[#678264] font-mono">{vatStr}</div>
              )}
            </button>

            {/* Expanded details */}
            {isExpanded && (
              <div className="border-t border-[#E6EDE0] px-3 py-2 text-xs text-[#4E654D] space-y-1">
                {trip.distance_km != null && (
                  <div className="flex justify-between">
                    <span className="text-[#678264]">距離</span>
                    <span>{trip.distance_km} km</span>
                  </div>
                )}
                {trip.elevation_gain != null && (
                  <div className="flex justify-between">
                    <span className="text-[#678264]">爬升</span>
                    <span>+{trip.elevation_gain} m</span>
                  </div>
                )}
                {trip.approach_time_min != null && (
                  <div className="flex justify-between">
                    <span className="text-[#678264]">接近</span>
                    <span>{formatMin(trip.approach_time_min)}</span>
                  </div>
                )}
                {trip.tour_time_min != null && (
                  <div className="flex justify-between">
                    <span className="text-[#678264]">溪內</span>
                    <span>{formatMin(trip.tour_time_min)}</span>
                  </div>
                )}
                {trip.return_time_min != null && (
                  <div className="flex justify-between">
                    <span className="text-[#678264]">回程</span>
                    <span>{formatMin(trip.return_time_min)}</span>
                  </div>
                )}
                {totalTime != null && (
                  <div className="flex justify-between font-medium">
                    <span className="text-[#678264]">總時間</span>
                    <span>{formatMin(totalTime)}</span>
                  </div>
                )}
                <div className="pt-1 border-t border-[#E6EDE0]">
                  <p className="text-[#678264] mb-0.5">停車場</p>
                  <p className="font-mono">{formatCoord(trip.parking_lat, trip.parking_lng)}</p>
                </div>
                <div>
                  <p className="text-[#678264] mb-0.5">入溪點</p>
                  <p className="font-mono">{formatCoord(trip.entry_lat, trip.entry_lng)}</p>
                </div>
                <div>
                  <p className="text-[#678264] mb-0.5">出溪點</p>
                  <p className="font-mono">{formatCoord(trip.exit_lat, trip.exit_lng)}</p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
