"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { TripReport, TripMediaItem, CanyonSummaryFacts as SummaryFactsType } from "@/types/canyon";
import CanyonSummaryFacts from "@/components/canyon/CanyonSummaryFacts";
import MediaViewer from "@/components/canyon/MediaViewer";
import TripMediaGallery from "@/components/canyon/TripMediaGallery";
import TripReportList from "@/components/canyon/TripReportList";
import WaypointManager, { type WaypointItem } from "@/components/canyon/WaypointManager";
import { activityLabel } from "@/lib/trips/activity";

const RouteMapWithChart = dynamic(() => import("@/components/RouteMapWithChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
      地圖載入中...
    </div>
  ),
});

// ---------------------------------------------------------------------------
// Split-view resize: the media viewer shares the map block's space with the
// map (desktop: side-by-side, mobile: stacked) instead of overlaying it.
// The viewer's share is capped at half of the shared block.
// ---------------------------------------------------------------------------

const MOBILE_QUERY = "(max-width: 767px)";
const SPLIT_STORAGE_KEY = "canyonnote.mediaViewer.splitFraction";
const MIN_FRACTION = 0.22;
const MAX_FRACTION = 0.5;
const DEFAULT_FRACTION = 0.4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function useMediaSplitPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [fraction, setFraction] = useState(DEFAULT_FRACTION);
  const fractionRef = useRef(fraction);
  fractionRef.current = fraction;
  const dragging = useRef(false);

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const sync = (mobile: boolean) => {
      setIsMobile(mobile);
      const key = `${SPLIT_STORAGE_KEY}.${mobile ? "mobile" : "desktop"}`;
      const stored = Number(localStorage.getItem(key));
      setFraction(stored > 0 ? clamp(stored, MIN_FRACTION, MAX_FRACTION) : DEFAULT_FRACTION);
    };
    sync(mql.matches);
    const handleChange = (e: MediaQueryListEvent) => sync(e.matches);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    document.body.style.userSelect = "none";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const next = isMobile
      ? (rect.bottom - e.clientY) / rect.height
      : (rect.right - e.clientX) / rect.width;
    setFraction(clamp(next, MIN_FRACTION, MAX_FRACTION));
  };

  const handlePointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    document.body.style.userSelect = "";
    const key = `${SPLIT_STORAGE_KEY}.${isMobile ? "mobile" : "desktop"}`;
    localStorage.setItem(key, String(fractionRef.current));
  };

  return { containerRef, isMobile, fraction, handlePointerDown, handlePointerMove, handlePointerUp };
}

interface CanyonInfo {
  id: string;
  slug: string;
  name: string;
  region: string;
  river_system: string | null;
  description: string | null;
  summary_facts: SummaryFactsType;
  parking_lat: number | null;
  parking_lng: number | null;
  entry_lat: number | null;
  entry_lng: number | null;
  exit_lat: number | null;
  exit_lng: number | null;
}

interface CanyonDetailClientProps {
  initialTripId?: string;
  trips: TripReport[];
  creatorNames: Record<string, string | null>;
  mediaByTripId: Record<string, TripMediaItem[]>;
  waypoints: WaypointItem[];
  canyon: CanyonInfo;
  currentUserId: string | null;
}

export default function CanyonDetailClient({ trips, initialTripId, creatorNames, mediaByTripId, waypoints, canyon, currentUserId }: CanyonDetailClientProps) {
  const [selectedTripId, setSelectedTripId] = useState<string>(
    trips.find((trip) => trip.id === initialTripId)?.id ?? trips[0]?.id ?? "",
  );
  const [viewerMediaId, setViewerMediaId] = useState<string | null>(null);
  const [focusPoint, setFocusPoint] = useState<{ lat: number; lng: number } | null>(null);
  const split = useMediaSplitPanel();

  const selectedTrip = trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null;
  const tripMedia = useMemo(
    () => mediaByTripId[selectedTripId] ?? [],
    [mediaByTripId, selectedTripId],
  );

  // Media is per-trip; clear any open viewer/focus when switching trip reports.
  useEffect(() => {
    setViewerMediaId(null);
    setFocusPoint(null);
  }, [selectedTripId]);

  function handleSelectMedia(item: TripMediaItem) {
    setFocusPoint({ lat: item.lat, lng: item.lng });
    setViewerMediaId(item.id);
  }

  const mapBlockRef = useRef<HTMLDivElement>(null);

  // On mobile the map block can be scrolled out of view by the time media is
  // selected (e.g. from the gallery further down the page) — bring it back
  // into view so the newly opened viewer (stacked below the map) is visible.
  useEffect(() => {
    if (viewerMediaId && split.isMobile) {
      mapBlockRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [viewerMediaId, split.isMobile]);

  const hasMap = Boolean(selectedTrip?.gpx_data);
  const currentParkingLat = selectedTrip?.parking_lat ?? canyon.parking_lat;
  const currentParkingLng = selectedTrip?.parking_lng ?? canyon.parking_lng;
  const currentEntryLat = selectedTrip?.entry_lat ?? null;
  const currentEntryLng = selectedTrip?.entry_lng ?? null;
  const currentExitLat = selectedTrip?.exit_lat ?? null;
  const currentExitLng = selectedTrip?.exit_lng ?? null;
  const currentLocationMarkers = useMemo(
    () => [
      currentParkingLat != null && currentParkingLng != null
        ? { id: `parking-${selectedTrip?.id ?? "default"}`, lat: currentParkingLat, lng: currentParkingLng, type: "parking", name: "停車場" }
        : null,
      currentEntryLat != null && currentEntryLng != null
        ? { id: `entry-${selectedTrip?.id ?? "default"}`, lat: currentEntryLat, lng: currentEntryLng, type: "entry", name: "入溪點" }
        : null,
      currentExitLat != null && currentExitLng != null
        ? { id: `exit-${selectedTrip?.id ?? "default"}`, lat: currentExitLat, lng: currentExitLng, type: "exit", name: "出溪點" }
        : null,
    ].filter((marker): marker is { id: string; lat: number; lng: number; type: string; name: string } => marker !== null),
    [currentEntryLat, currentEntryLng, currentExitLat, currentExitLng, currentParkingLat, currentParkingLng, selectedTrip?.id],
  );

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8 md:pt-6">
      {/* LEFT: Map (+ media viewer, split side-by-side / stacked, never overlaid) */}
      {hasMap && (
        <div ref={mapBlockRef} className="min-w-0 w-full md:sticky md:top-4 md:w-[72%]">
          <div
            ref={split.containerRef}
            className="flex h-[62vh] w-full flex-col overflow-hidden rounded-xl border border-[#C9D4BE] md:h-[90vh] md:flex-row"
          >
            <div className="relative min-h-0 min-w-0 flex-1">
              <RouteMapWithChart
                key={selectedTripId}
                gpxData={selectedTrip!.gpx_data!}
                color="#FF6B35"
                waypoints={[...waypoints, ...currentLocationMarkers]}
                media={tripMedia.map((item) => ({
                  id: item.id,
                  lat: item.lat,
                  lng: item.lng,
                  media_type: item.media_type,
                }))}
                focusPoint={focusPoint}
                activeMediaId={viewerMediaId}
                onMediaMarkerClick={(id) => {
                  const item = tripMedia.find((m) => m.id === id);
                  if (item) handleSelectMedia(item);
                }}
              />
            </div>

            {viewerMediaId && (
              <>
                <div
                  onPointerDown={split.handlePointerDown}
                  onPointerMove={split.handlePointerMove}
                  onPointerUp={split.handlePointerUp}
                  onPointerCancel={split.handlePointerUp}
                  className="relative z-10 flex h-3 shrink-0 touch-none items-center justify-center bg-[#0B0F0A] hover:bg-white/10 md:h-full md:w-3 md:cursor-col-resize"
                  style={{ cursor: split.isMobile ? "row-resize" : undefined }}
                >
                  <div className="h-1 w-10 rounded-full bg-white/25 md:h-10 md:w-1" />
                </div>

                <div
                  className="relative min-h-0 min-w-0 shrink-0"
                  style={split.isMobile ? { height: `${split.fraction * 100}%` } : { width: `${split.fraction * 100}%` }}
                >
                  <MediaViewer
                    items={tripMedia}
                    activeId={viewerMediaId}
                    onClose={() => setViewerMediaId(null)}
                    onNavigate={(id) => {
                      setViewerMediaId(id);
                      const item = tripMedia.find((m) => m.id === id);
                      if (item) setFocusPoint({ lat: item.lat, lng: item.lng });
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* RIGHT: Info + Trip Reports */}
      <div className={`min-w-0 flex w-full flex-col gap-4 px-4 md:px-0 ${hasMap ? "md:w-[28%]" : ""}`}>
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-3xl font-bold text-[#1F331F]">{canyon.name}</h2>
            {selectedTrip?.rating != null && (
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-[#D5DEC9] bg-[#FFFEF8] px-3 py-2">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className="text-xl leading-none"
                      style={{ color: star <= Math.round(selectedTrip.rating!) ? "#F59E0B" : "#D1D5DB" }}
                    >
                      ★
                    </span>
                  ))}
                </div>
                <span className="mt-0.5 text-xs text-[#9EB89B]">
                  {selectedTrip.rating.toFixed(1)} / 5
                </span>
              </div>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-sm text-[#4E654D]">
            <span>{canyon.region}</span>
            {[...new Set(trips.map((trip) => activityLabel(trip.activity_type)))].map((label) => (
              <span key={label} className="rounded-full bg-[#DCE7D3] px-2 text-xs">{label}</span>
            ))}
            {canyon.river_system && <span>· {canyon.river_system}</span>}
          </div>
          {canyon.description && (
            <p className="mt-2 text-sm text-[#4E654D]">{canyon.description}</p>
          )}
        </div>

        {selectedTrip && <CanyonSummaryFacts trip={selectedTrip} />}

        <div className="min-w-0 rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] p-4">
          <h3 className="mb-2 text-sm font-semibold text-[#678264]">位置資訊</h3>
          {selectedTrip && (
            <p className="mb-3 text-xs text-[#7A9077]">
              目前 GPX：{selectedTrip.trip_date}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
            {currentParkingLat != null && currentParkingLng != null ? (
              <div className="min-w-0">
                <p className="text-[#678264]">停車場</p>
                <p className="break-all font-mono text-xs">
                  {currentParkingLat.toFixed(5)}, {currentParkingLng.toFixed(5)}
                </p>
              </div>
            ) : <p className="text-xs text-[#678264]">停車場未記錄</p>}
            {currentEntryLat != null && currentEntryLng != null ? (
              <div className="min-w-0">
                <p className="text-[#678264]">入溪點</p>
                <p className="break-all font-mono text-xs">
                  {currentEntryLat.toFixed(5)}, {currentEntryLng.toFixed(5)}
                </p>
              </div>
            ) : <p className="text-xs text-[#678264]">入溪點未記錄</p>}
            {currentExitLat != null && currentExitLng != null ? (
              <div className="min-w-0">
                <p className="text-[#678264]">出溪點</p>
                <p className="break-all font-mono text-xs">
                  {currentExitLat.toFixed(5)}, {currentExitLng.toFixed(5)}
                </p>
              </div>
            ) : <p className="text-xs text-[#678264]">出溪點未記錄</p>}
          </div>
          {selectedTrip?.shuttle_info && (
            <div className="mt-3 border-t border-[#E6EDE0] pt-3">
              <p className="mb-1 text-sm font-medium text-[#678264]">接駁資訊</p>
              <p className="whitespace-pre-wrap text-sm text-[#4E654D]">{selectedTrip.shuttle_info}</p>
            </div>
          )}
        </div>

        <TripMediaGallery
          items={tripMedia}
          selectedId={viewerMediaId}
          onSelect={handleSelectMedia}
        />

        <TripReportList
          routeName={canyon.name}
          trips={trips}
          selectedTripId={selectedTripId}
          onSelect={setSelectedTripId}
          creatorNames={creatorNames}
        />

        <WaypointManager
          waypoints={waypoints}
          canyonId={canyon.id}
          canyonSlug={canyon.slug}
          currentUserId={currentUserId}
        />
      </div>
    </div>
  );
}
