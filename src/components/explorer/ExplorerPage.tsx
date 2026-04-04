"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";

import type { ExplorerRoute } from "@/types/canyon";
import { searchRoutes } from "@/lib/explorer/helpers";
import SearchBar from "@/components/explorer/SearchBar";
import RouteInfoPanel from "@/components/explorer/RouteInfoPanel";
import TripList from "@/components/explorer/TripList";
import ElevationPanel from "@/components/explorer/ElevationPanel";

const ExplorerMap = dynamic(() => import("@/components/explorer/ExplorerMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
      地圖載入中…
    </div>
  ),
});

interface ExplorerPageProps {
  routes: ExplorerRoute[];
}

export default function ExplorerPage({ routes }: ExplorerPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredRoutes, setFilteredRoutes] = useState<ExplorerRoute[]>(routes);
  const [selectedRoute, setSelectedRoute] = useState<ExplorerRoute | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Recompute filtered routes when query or source routes change
  useEffect(() => {
    const results = searchRoutes(routes, searchQuery);
    setFilteredRoutes(results);

    // Auto-select when exactly one result remains
    if (results.length === 1 && searchQuery.trim()) {
      const route = results[0];
      setSelectedRoute(route);
      setSelectedTripId(route.default_trip?.id ?? null);
      setIsPanelOpen(true);
    }
  }, [searchQuery, routes]);

  // Derive the active trip
  const selectedTrip =
    selectedRoute?.trip_reports.find((t) => t.id === selectedTripId) ??
    selectedRoute?.default_trip ??
    null;

  const handleRouteClick = (route: ExplorerRoute) => {
    setSelectedRoute(route);
    setSelectedTripId(route.default_trip?.id ?? null);
    setIsPanelOpen(true);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* FULLSCREEN MAP — base layer */}
      <div className="absolute inset-0">
        <ExplorerMap
          routes={filteredRoutes}
          selectedRouteId={selectedRoute?.id ?? null}
          selectedTrack={selectedTrip?.simplified_track ?? null}
          onRouteClick={handleRouteClick}
        />
      </div>

      {/* TOP BAR — title + search */}
      <div className="absolute left-0 right-0 top-0 z-[1000] flex items-center gap-3 bg-[#162417]/90 px-4 py-2 backdrop-blur-sm">
        <h1 className="text-sm font-semibold text-[#F2F7EF] shrink-0">
          建德筆記 CanyonNote
        </h1>
        <SearchBar
          query={searchQuery}
          onChange={setSearchQuery}
          onSearch={setSearchQuery}
        />
        <span className="shrink-0 text-xs text-[#9DB69A] hidden sm:block">
          {filteredRoutes.length} 條路線
        </span>
      </div>

      {/* RIGHT PANEL — canyon route info */}
      {isPanelOpen && selectedRoute && selectedTrip && (
        <RouteInfoPanel
          route={selectedRoute}
          selectedTrip={selectedTrip}
          onClose={() => setIsPanelOpen(false)}
        >
          <TripList
            trips={selectedRoute.trip_reports}
            selectedTripId={selectedTripId}
            onSelect={(tripId) => setSelectedTripId(tripId)}
          />
        </RouteInfoPanel>
      )}

      {/* BOTTOM PANEL — elevation chart (only when trip has gpx_data) */}
      {isPanelOpen && selectedTrip?.gpx_data && (
        <ElevationPanel gpxData={selectedTrip.gpx_data} />
      )}
    </div>
  );
}
