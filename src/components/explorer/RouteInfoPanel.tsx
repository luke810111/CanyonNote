"use client";

import type { ReactNode } from "react";
import type { ExplorerRoute, ExplorerTripReport } from "@/types/canyon";
import CanyonSummaryFacts from "@/components/canyon/CanyonSummaryFacts";
import StarRating from "@/components/explorer/StarRating";
import { computeExplorerSummaryFacts } from "@/lib/explorer/summary";

function formatCoord(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null) return "—";
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

interface RouteInfoPanelProps {
  route: ExplorerRoute;
  selectedTrip: ExplorerTripReport;
  onClose: () => void;
  children?: ReactNode;
}

export default function RouteInfoPanel({
  route,
  selectedTrip,
  onClose,
  children,
}: RouteInfoPanelProps) {
  const facts = computeExplorerSummaryFacts(route.trip_reports);

  // Prefer trip-level coords, fallback to canyon-level
  const parkingLat = selectedTrip.parking_lat ?? route.parking_lat;
  const parkingLng = selectedTrip.parking_lng ?? route.parking_lng;
  const entryLat = selectedTrip.entry_lat ?? route.entry_lat;
  const entryLng = selectedTrip.entry_lng ?? route.entry_lng;
  const exitLat = selectedTrip.exit_lat ?? route.exit_lat;
  const exitLng = selectedTrip.exit_lng ?? route.exit_lng;

  return (
    <div className="fixed right-0 top-[48px] bottom-0 w-80 md:w-96 bg-[#FFFEF8] border-l border-[#D5DEC9] overflow-y-auto shadow-xl z-[1001] flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-4 pt-4 pb-3 border-b border-[#E6EDE0] shrink-0">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[#1F331F] leading-tight truncate">{route.name}</h2>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-[#4E654D]">
            <span>{route.region}</span>
            {route.river_system && (
              <>
                <span className="text-[#D5DEC9]">·</span>
                <span>{route.river_system}</span>
              </>
            )}
          </div>
          {route.description && (
            <p className="mt-1 text-xs text-[#678264] line-clamp-2">{route.description}</p>
          )}
        </div>
        <button
          onClick={onClose}
          className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full text-[#678264] hover:bg-[#E6EDE0] hover:text-[#1D2B1D] transition-colors text-lg leading-none"
          aria-label="關閉面板"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Star rating above the facts panel */}
        {facts.avg_rating !== null && (
          <div className="flex items-center gap-2">
            <StarRating rating={Math.round(facts.avg_rating)} />
            <span className="text-xs text-[#9EB89B]">{facts.avg_rating} / 5</span>
          </div>
        )}

        {/* Summary facts */}
        <CanyonSummaryFacts facts={facts} />

        {/* Coordinates */}
        <div className="rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] p-3">
          <h3 className="mb-2 text-xs font-semibold text-[#678264] uppercase tracking-wider">位置資訊</h3>
          <div className="space-y-1.5 text-xs">
            {parkingLat !== null && parkingLng !== null && (
              <div>
                <p className="text-[#678264]">停車場</p>
                <p className="font-mono text-[#1D2B1D]">{formatCoord(parkingLat, parkingLng)}</p>
              </div>
            )}
            <div>
              <p className="text-[#678264]">入溪點</p>
              <p className="font-mono text-[#1D2B1D]">{formatCoord(entryLat, entryLng)}</p>
            </div>
            <div>
              <p className="text-[#678264]">出溪點</p>
              <p className="font-mono text-[#1D2B1D]">{formatCoord(exitLat, exitLng)}</p>
            </div>
          </div>
        </div>

        {/* Trip list slot */}
        {children}
      </div>
    </div>
  );
}
