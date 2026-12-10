"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { TripReport, TripMediaItem, CanyonSummaryFacts as SummaryFactsType } from "@/types/canyon";
import CanyonSummaryFacts from "@/components/canyon/CanyonSummaryFacts";
import MediaLightbox from "@/components/canyon/MediaLightbox";
import TripMediaGallery from "@/components/canyon/TripMediaGallery";
import TripReportList from "@/components/canyon/TripReportList";
import WaypointManager, { type WaypointItem } from "@/components/canyon/WaypointManager";

const RouteMapWithChart = dynamic(() => import("@/components/RouteMapWithChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
      地圖載入中...
    </div>
  ),
});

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
  trips: TripReport[];
  creatorNames: Record<string, string | null>;
  mediaByTripId: Record<string, TripMediaItem[]>;
  waypoints: WaypointItem[];
  canyon: CanyonInfo;
  currentUserId: string | null;
}

export default function CanyonDetailClient({ trips, creatorNames, mediaByTripId, waypoints, canyon, currentUserId }: CanyonDetailClientProps) {
  const [selectedTripId, setSelectedTripId] = useState<string>(trips[0]?.id ?? "");
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [focusPoint, setFocusPoint] = useState<{ lat: number; lng: number } | null>(null);

  const selectedTrip = trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null;
  const tripMedia = useMemo(
    () => mediaByTripId[selectedTripId] ?? [],
    [mediaByTripId, selectedTripId],
  );
  const photoItems = useMemo(() => tripMedia.filter((item) => item.media_type === "photo"), [tripMedia]);

  // Media is per-trip; clear any open lightbox/focus when switching trip reports.
  useEffect(() => {
    setLightboxId(null);
    setFocusPoint(null);
  }, [selectedTripId]);

  function handleSelectMedia(item: TripMediaItem) {
    setFocusPoint({ lat: item.lat, lng: item.lng });

    if (item.media_type === "video") {
      if (item.external_url) {
        window.open(item.external_url, "_blank", "noopener,noreferrer");
      }
      return;
    }

    setLightboxId(item.id);
  }
  const hasMap = Boolean(selectedTrip?.gpx_data);
  const currentParkingLat = selectedTrip?.parking_lat ?? canyon.parking_lat;
  const currentParkingLng = selectedTrip?.parking_lng ?? canyon.parking_lng;
  const currentEntryLat = selectedTrip?.entry_lat ?? canyon.entry_lat;
  const currentEntryLng = selectedTrip?.entry_lng ?? canyon.entry_lng;
  const currentExitLat = selectedTrip?.exit_lat ?? canyon.exit_lat;
  const currentExitLng = selectedTrip?.exit_lng ?? canyon.exit_lng;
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
      {/* LEFT: Map */}
      {hasMap && (
        <div className="min-w-0 w-full md:sticky md:top-4 md:w-[72%]">
          <div className="h-[62vh] w-full overflow-hidden rounded-xl border border-[#C9D4BE] md:h-[90vh]">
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
              onMediaMarkerClick={(id) => {
                const item = tripMedia.find((m) => m.id === id);
                if (item) handleSelectMedia(item);
              }}
            />
          </div>
        </div>
      )}

      {/* RIGHT: Info + Trip Reports */}
      <div className={`min-w-0 flex w-full flex-col gap-4 px-4 md:px-0 ${hasMap ? "md:w-[28%]" : ""}`}>
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-3xl font-bold text-[#1F331F]">{canyon.name}</h2>
            {canyon.summary_facts.avg_rating != null && (
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-[#D5DEC9] bg-[#FFFEF8] px-3 py-2">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className="text-xl leading-none"
                      style={{ color: star <= Math.round(canyon.summary_facts.avg_rating!) ? "#F59E0B" : "#D1D5DB" }}
                    >
                      ★
                    </span>
                  ))}
                </div>
                <span className="mt-0.5 text-xs text-[#9EB89B]">
                  {canyon.summary_facts.avg_rating.toFixed(1)} / 5
                </span>
              </div>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-sm text-[#4E654D]">
            <span>{canyon.region}</span>
            {canyon.river_system && <span>· {canyon.river_system}</span>}
          </div>
          {canyon.description && (
            <p className="mt-2 text-sm text-[#4E654D]">{canyon.description}</p>
          )}
        </div>

        <CanyonSummaryFacts facts={canyon.summary_facts} />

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
            ) : null}
            {currentEntryLat != null && currentEntryLng != null ? (
              <div className="min-w-0">
                <p className="text-[#678264]">入溪點</p>
                <p className="break-all font-mono text-xs">
                  {currentEntryLat.toFixed(5)}, {currentEntryLng.toFixed(5)}
                </p>
              </div>
            ) : null}
            {currentExitLat != null && currentExitLng != null ? (
              <div className="min-w-0">
                <p className="text-[#678264]">出溪點</p>
                <p className="break-all font-mono text-xs">
                  {currentExitLat.toFixed(5)}, {currentExitLng.toFixed(5)}
                </p>
              </div>
            ) : null}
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
          selectedId={lightboxId}
          onSelect={handleSelectMedia}
        />

        <TripReportList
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

      {lightboxId && (
        <MediaLightbox
          items={photoItems}
          activeId={lightboxId}
          onClose={() => setLightboxId(null)}
          onNavigate={(id) => {
            setLightboxId(id);
            const item = tripMedia.find((m) => m.id === id);
            if (item) setFocusPoint({ lat: item.lat, lng: item.lng });
          }}
        />
      )}
    </div>
  );
}
