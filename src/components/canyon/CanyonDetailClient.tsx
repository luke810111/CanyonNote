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
import { clampSidebarFraction } from "@/lib/map/track-inspection";

const RouteMapWithChart = dynamic(() => import("@/components/RouteMapWithChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
      地圖載入中...
    </div>
  ),
});

// ---------------------------------------------------------------------------
// The entire tabbed sidebar shares space with the map, capped at two-thirds.
// ---------------------------------------------------------------------------

const MOBILE_QUERY = "(max-width: 767px)";
const SPLIT_STORAGE_KEY = "canyonnote.detail.sidebarFraction";
const DEFAULT_FRACTION = 1 / 3;

function useSidebarSplitPanel() {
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
      try {
        const stored = Number(localStorage.getItem(SPLIT_STORAGE_KEY));
        setFraction(Number.isFinite(stored) && stored > 0 ? clampSidebarFraction(stored) : DEFAULT_FRACTION);
      } catch { /* Storage may be disabled; keep the default. */ }
    };
    sync(mql.matches);
    const handleChange = (e: MediaQueryListEvent) => sync(e.matches);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobile || e.button !== 0) return;
    dragging.current = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const next = clampSidebarFraction((rect.right - e.clientX) / Math.max(1, rect.width - 12));
    fractionRef.current = next;
    setFraction(next);
  };

  const handlePointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    try { localStorage.setItem(SPLIT_STORAGE_KEY, String(fractionRef.current)); } catch { /* Optional persistence. */ }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = clampSidebarFraction(e.key === "Home" ? 0.25 : e.key === "End" ? 2 / 3
      : fractionRef.current + (e.key === "ArrowLeft" ? 0.025 : -0.025));
    fractionRef.current = next;
    setFraction(next);
    try { localStorage.setItem(SPLIT_STORAGE_KEY, String(next)); } catch { /* Optional persistence. */ }
  };
  return { containerRef, isMobile, fraction, handlePointerDown, handlePointerMove, handlePointerUp, handleKeyDown };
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
  const [activeTab, setActiveTab] = useState<"info" | "media">("info");
  const [focusPoint, setFocusPoint] = useState<{ lat: number; lng: number } | null>(null);
  const split = useSidebarSplitPanel();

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
    setActiveTab("media");
    setFocusPoint({ lat: item.lat, lng: item.lng });
    setViewerMediaId(item.id);
  }

  const sidebarRef = useRef<HTMLDivElement>(null);

  // A map marker can open media below the fold on mobile.
  useEffect(() => {
    if (viewerMediaId && split.isMobile) {
      sidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
    <div ref={split.containerRef} className="flex flex-col gap-6 md:flex-row md:items-start md:gap-0 md:pt-6">
      {/* LEFT: Map stays mounted when tabs change. */}
      {hasMap && (
        <div className="min-w-0 w-full md:sticky md:top-4 md:flex-1">
          <div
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

          </div>
        </div>
      )}

      {hasMap && (
        <div
          role="separator"
          aria-label="調整溪谷側欄寬度"
          aria-orientation="vertical"
          aria-valuemin={25}
          aria-valuemax={67}
          aria-valuenow={Math.round(split.fraction * 100)}
          tabIndex={split.isMobile ? -1 : 0}
          onPointerDown={split.handlePointerDown}
          onPointerMove={split.handlePointerMove}
          onPointerUp={split.handlePointerUp}
          onPointerCancel={split.handlePointerUp}
          onLostPointerCapture={split.handlePointerUp}
          onKeyDown={split.handleKeyDown}
          className="sticky top-4 hidden h-[90vh] w-3 shrink-0 touch-none select-none cursor-col-resize items-center justify-center rounded hover:bg-[#D5DEC9] focus-visible:outline-2 focus-visible:outline-[#3D8048] md:flex"
        >
          <span className="h-12 w-1 rounded bg-[#9DB69A]" />
        </div>
      )}
      {/* RIGHT: shared, resizable information / media sidebar */}
      <div ref={sidebarRef} className="min-w-0 flex w-full shrink-0 flex-col gap-4 px-4 md:sticky md:top-4 md:h-[90vh] md:px-0"
        style={hasMap && !split.isMobile ? { width: `calc((100% - 12px) * ${split.fraction})` } : undefined}
        data-testid="canyon-sidebar"
      >
        <div className="shrink-0">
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
        </div>

        <label className="flex shrink-0 flex-col gap-1 text-sm text-[#4E654D]">
          探訪紀錄
          <select aria-label="探訪紀錄" className="min-h-11 w-full rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] px-3"
            value={selectedTripId} onChange={(event) => setSelectedTripId(event.target.value)}>
            {trips.map((trip) => <option key={trip.id} value={trip.id}>{trip.trip_date} · {activityLabel(trip.activity_type)}</option>)}
          </select>
        </label>
        <div role="tablist" aria-label="溪谷內容" className="flex shrink-0 border-b border-[#D5DEC9]">
          {(["info", "media"] as const).map((tab) => (
            <button key={tab} id={`canyon-tab-${tab}`} role="tab" aria-selected={activeTab === tab}
              aria-controls={`canyon-panel-${tab}`} tabIndex={activeTab === tab ? 0 : -1}
              onClick={() => setActiveTab(tab)}
              onKeyDown={(event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === "Home" ? "info" : event.key === "End" ? "media" : tab === "info" ? "media" : "info";
                setActiveTab(next);
                document.getElementById(`canyon-tab-${next}`)?.focus();
              }}
              className={`min-h-11 flex-1 border-b-2 px-3 py-2 text-sm font-semibold ${activeTab === tab ? "border-[#3D8048] text-[#1F331F]" : "border-transparent text-[#678264]"}`}
            >{tab === "info" ? "溪谷資訊" : `影像（${tripMedia.length}）`}</button>
          ))}
        </div>
        <div id="canyon-panel-info" role="tabpanel" tabIndex={0} aria-labelledby="canyon-tab-info" hidden={activeTab !== "info"} className="min-h-0 space-y-4 md:flex-1 md:overflow-y-auto">
        {canyon.description && <p className="text-sm text-[#4E654D]">{canyon.description}</p>}
        {selectedTrip && <CanyonSummaryFacts trip={selectedTrip} />}

        <div className="min-w-0 rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] p-4">
          <h3 className="mb-2 text-sm font-semibold text-[#678264]">位置資訊</h3>
          {selectedTrip && (
            <p className="mb-3 text-xs text-[#7A9077]">
              目前 GPX：{selectedTrip.trip_date}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 text-sm">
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
        <div id="canyon-panel-media" role="tabpanel" tabIndex={0} aria-labelledby="canyon-tab-media" hidden={activeTab !== "media"} className="min-h-0 space-y-4 md:flex-1 md:overflow-y-auto">
          {activeTab === "media" && (
            <>
              {viewerMediaId && (
                <div className="h-[55svh] min-h-[300px] overflow-hidden rounded-xl md:h-[65vh]">
                  <MediaViewer items={tripMedia} activeId={viewerMediaId}
                    onClose={() => setViewerMediaId(null)}
                    onNavigate={(id) => {
                      const item = tripMedia.find((media) => media.id === id);
                      if (item) handleSelectMedia(item);
                    }} />
                </div>
              )}
              <TripMediaGallery items={tripMedia} selectedId={viewerMediaId} onSelect={handleSelectMedia} />
              {!tripMedia.length && <p className="py-8 text-center text-sm text-[#678264]">這次探訪尚無公開影像</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
