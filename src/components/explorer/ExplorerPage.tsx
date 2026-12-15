"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

import type { ExplorerRoute } from "@/types/canyon";
import type { HoverPoint } from "@/components/elevation/ElevationChart";
import { searchRoutes, filterRoutesByActivity } from "@/lib/explorer/helpers";
import ActivityFilter from "@/components/explorer/ActivityFilter";
import type { ActivityFilter as ActivityFilterValue } from "@/lib/trips/activity";
import CardOverviewGrid from "@/components/explorer/CardOverviewGrid";
import { sortRoutesForCardOverview } from "@/lib/explorer/helpers";
import SearchBar from "@/components/explorer/SearchBar";
import RouteInfoPanel from "@/components/explorer/RouteInfoPanel";
import TripList from "@/components/explorer/TripList";
import ElevationPanel from "@/components/explorer/ElevationPanel";
import DynamicElevationChart from "@/components/elevation/DynamicElevationChart";
import CanyonNoteLogo from "@/components/brand/CanyonNoteLogo";
import { logoutAction } from "@/lib/auth/actions";
import { APP_VERSION } from "@/lib/app-version";
import { createSupabaseClient } from "@/lib/supabase/client";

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
  memberCount: number;
  initialViewMode?: "cards" | "map";
  authUser: {
    email: string | null;
    displayName: string | null;
  } | null;
}

export default function ExplorerPage({ routes, authUser, initialViewMode = "cards" }: ExplorerPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activity, setActivity] = useState<ActivityFilterValue>("all");
  const filteredRoutes = useMemo(
    () => filterRoutesByActivity(searchRoutes(routes, searchQuery), activity),
    [routes, searchQuery, activity],
  );
  const [viewMode, setViewMode] = useState<"cards" | "map">(initialViewMode);
  const [selectedRoute, setSelectedRoute] = useState<ExplorerRoute | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState<HoverPoint | null>(null);
  const [panelWidth, setPanelWidth] = useState(384);
  const [isMobile, setIsMobile] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobilePanelExpanded, setMobilePanelExpanded] = useState(false);

  // gpx_data is fetched on-demand when a route is selected (not included in initial payload)
  const [gpxDataMap, setGpxDataMap] = useState<Record<string, string>>({});
  const fetchingRef = useRef<Set<string>>(new Set());
  const gpxDataMapRef = useRef<Record<string, string>>({});
  gpxDataMapRef.current = gpxDataMap;

  const fetchGpxData = useCallback(async (tripId: string) => {
    if (gpxDataMapRef.current[tripId] || fetchingRef.current.has(tripId)) return;
    fetchingRef.current.add(tripId);
    try {
      const supabase = createSupabaseClient();
      const { data } = await supabase
        .from("trip_reports")
        .select("gpx_data")
        .eq("id", tripId)
        .single();
      const gpxData = (data as { gpx_data: string | null } | null)?.gpx_data;
      if (gpxData) {
        setGpxDataMap((prev) => ({ ...prev, [tripId]: gpxData }));
      }
    } finally {
      fetchingRef.current.delete(tripId);
    }
  }, []); // stable: reads from refs, no state deps

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const syncLayout = (matches: boolean) => {
      setIsMobile(matches);
    };

    syncLayout(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      syncLayout(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  // Recompute filtered routes when query or source routes change
  useEffect(() => {
    const results = filteredRoutes;

    // Auto-select when exactly one result remains
    if (results.length === 1 && searchQuery.trim()) {
      const route = results[0];
      setSelectedRoute(route);
      const tripId = route.default_trip?.id ?? null;
      setSelectedTripId(tripId);
      setIsPanelOpen(true);
      if (tripId) void fetchGpxData(tripId);
    } else {
      setSelectedRoute((current) => current ? results.find((route) => route.id === current.id) ?? null : null);
    }
    setHoveredPoint(null);
  }, [searchQuery, filteredRoutes, fetchGpxData]);

  // Derive the active trip — inject fetched gpx_data if available
  const baseTrip =
    selectedRoute?.trip_reports.find((t) => t.id === selectedTripId) ??
    selectedRoute?.default_trip ??
    null;
  const selectedTrip = baseTrip
    ? { ...baseTrip, gpx_data: gpxDataMap[baseTrip.id] ?? baseTrip.gpx_data }
    : null;
  const showInfoFooter = !(isPanelOpen && selectedTrip?.gpx_data);

  const handleRouteClick = (route: ExplorerRoute) => {
    setHoveredPoint(null);
    setSelectedRoute(route);
    const tripId = route.default_trip?.id ?? null;
    setSelectedTripId(tripId);
    setIsPanelOpen(true);
    setMobilePanelExpanded(isMobile);
    if (tripId) void fetchGpxData(tripId);
  };

  const activeTripId = baseTrip?.id;
  useEffect(() => {
    if (activeTripId) void fetchGpxData(activeTripId);
  }, [activeTripId, fetchGpxData]);

  const viewModeTabs = (
    <div className="flex gap-2">
      <button
        onClick={() => setViewMode("cards")}
        className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
          viewMode === "cards"
            ? "bg-white text-[#162417] font-semibold"
            : "border-0 text-[#9DB69A] hover:text-[#F2F7EF]"
        }`}
      >
        卡片總覽
      </button>
      <button
        onClick={() => setViewMode("map")}
        className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
          viewMode === "map"
            ? "bg-white text-[#162417] font-semibold"
            : "border-0 text-[#9DB69A] hover:text-[#F2F7EF]"
        }`}
      >
        全域地圖
      </button>
    </div>
  );

  if (viewMode === "cards") {
    const sortedFilteredRoutes = sortRoutesForCardOverview(filteredRoutes);

    return (
      <div className="min-h-screen bg-[#F6F4EE]">
        <div className="sticky top-0 z-50 flex items-center gap-3 bg-[#162417] px-4 py-2">
          {/* Logo + mobile nav dropdown */}
          <div className="relative">
            <button
              onClick={() => isMobile && setNavOpen((o) => !o)}
              className="flex items-center gap-1 shrink-0"
              aria-label="導覽選單"
            >
              <CanyonNoteLogo />
              {isMobile && (
                <span className="text-[#9DB69A] text-xs ml-0.5" style={{ transition: "transform 0.2s", display: "inline-block", transform: navOpen ? "rotate(180deg)" : "rotate(0deg)" }}>
                  ▼
                </span>
              )}
            </button>

            {/* Mobile dropdown */}
            {isMobile && navOpen && (
              <div className="absolute left-0 top-full mt-1 z-[2000] min-w-[120px] rounded-lg border border-[#2A3A2A] bg-[#162417] shadow-lg py-1">
                <button
                  onClick={() => { setViewMode("cards"); setNavOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-sm ${viewMode === "cards" ? "text-white font-semibold" : "text-[#9DB69A] hover:text-white"}`}
                >
                  卡片總覽
                </button>
                <button
                  onClick={() => { setViewMode("map"); setNavOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-sm ${viewMode !== "cards" ? "text-white font-semibold" : "text-[#9DB69A] hover:text-white"}`}
                >
                  全域地圖
                </button>
              </div>
            )}
          </div>

          {/* Desktop tabs — hidden on mobile */}
          {!isMobile && viewModeTabs}
          <ActivityFilter value={activity} onChange={setActivity} />
          <SearchBar
            query={searchQuery}
            onChange={setSearchQuery}
            onSearch={setSearchQuery}
          />
          <span className="hidden shrink-0 text-xs text-[#9DB69A] sm:block">
            {filteredRoutes.length} 條路線
          </span>
          <div className="ml-auto flex items-center" style={{ position: "relative", zIndex: 3000 }}>
            {authUser ? (
              <>
                <button
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="flex items-center gap-1.5 rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#F2F7EF] transition hover:bg-[#F2F7EF] hover:text-[#162417] sm:text-sm"
                >
                  <span>{authUser.displayName || authUser.email || "用戶"}</span>
                  <span className="text-[10px]" style={{ display: "inline-block", transition: "transform 0.2s", transform: userMenuOpen ? "rotate(180deg)" : "rotate(0deg)" }}>▼</span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 z-[3000] min-w-[120px] rounded-lg border border-[#2A3A2A] bg-[#162417] shadow-lg py-1">
                  <Link
                      href="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                    >
                      個人頁面
                    </Link>
                    <Link
                      href="/contribute"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                    >
                      上傳資料
                    </Link>
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        className="w-full text-left px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                      >
                        登出
                      </button>
                    </form>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/auth/login"
                className="rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#F2F7EF] transition hover:bg-[#F2F7EF] hover:text-[#162417] sm:text-sm"
              >
                登入
              </Link>
            )}
          </div>
        </div>
        {/* Cards grid */}
        <main className="mx-auto w-full max-w-6xl px-6 py-8">
          <CardOverviewGrid
            routes={sortedFilteredRoutes}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery("")}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-screen overflow-hidden">
      {/* FULLSCREEN MAP — base layer */}
      <div className="absolute inset-0">
        <ExplorerMap
          routes={filteredRoutes}
          selectedRouteId={selectedRoute?.id ?? null}
          selectedTrack={selectedTrip?.simplified_track ?? null}
          onRouteClick={handleRouteClick}
          hoveredPoint={hoveredPoint}
          gpxData={selectedTrip?.gpx_data}
          onHoverPoint={setHoveredPoint}
        />
      </div>

      {/* TOP BAR — title + search */}
      <div className="absolute left-0 right-0 top-0 z-[2000] flex items-center gap-3 bg-[#162417]/90 px-4 py-2 backdrop-blur-sm">
        {/* Logo + mobile nav dropdown */}
        <div className="relative">
          <button
            onClick={() => isMobile && setNavOpen((o) => !o)}
            className="flex items-center gap-1 shrink-0"
            aria-label="導覽選單"
          >
            <CanyonNoteLogo />
            {isMobile && (
              <span className="text-[#9DB69A] text-xs ml-0.5" style={{ transition: "transform 0.2s", display: "inline-block", transform: navOpen ? "rotate(180deg)" : "rotate(0deg)" }}>
                ▼
              </span>
            )}
          </button>

          {/* Mobile dropdown */}
          {isMobile && navOpen && (
            <div className="absolute left-0 top-full mt-1 z-[2000] min-w-[120px] rounded-lg border border-[#2A3A2A] bg-[#162417] shadow-lg py-1">
              <button
                onClick={() => { setViewMode("cards"); setNavOpen(false); }}
                className={`w-full text-left px-4 py-2 text-sm ${viewMode !== "map" ? "text-white font-semibold" : "text-[#9DB69A] hover:text-white"}`}
              >
                卡片總覽
              </button>
              <button
                onClick={() => { setViewMode("map"); setNavOpen(false); }}
                className={`w-full text-left px-4 py-2 text-sm ${viewMode === "map" ? "text-white font-semibold" : "text-[#9DB69A] hover:text-white"}`}
              >
                全域地圖
              </button>
            </div>
          )}
        </div>

        {/* Desktop tabs — hidden on mobile */}
        {!isMobile && viewModeTabs}
        <ActivityFilter value={activity} onChange={setActivity} />
        <SearchBar
          query={searchQuery}
          onChange={setSearchQuery}
          onSearch={setSearchQuery}
        />
        <span className="hidden shrink-0 text-xs text-[#9DB69A] sm:block">
          {filteredRoutes.length} 條路線
        </span>
        <div className="ml-auto flex items-center" style={{ position: "relative", zIndex: 3000 }}>
          {authUser ? (
            <>
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#F2F7EF] transition hover:bg-[#F2F7EF] hover:text-[#162417] sm:text-sm"
              >
                <span>{authUser.displayName || authUser.email || "用戶"}</span>
                <span className="text-[10px]" style={{ display: "inline-block", transition: "transform 0.2s", transform: userMenuOpen ? "rotate(180deg)" : "rotate(0deg)" }}>▼</span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1 z-[3000] min-w-[120px] rounded-lg border border-[#2A3A2A] bg-[#162417] shadow-lg py-1">
                  <Link
                    href="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                  >
                    個人頁面
                  </Link>
                  <Link
                    href="/contribute"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                  >
                    上傳資料
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="w-full text-left px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                    >
                      登出
                    </button>
                  </form>
                </div>
              )}
            </>
          ) : (
            <Link
              href="/auth/login"
              className="rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#F2F7EF] transition hover:bg-[#F2F7EF] hover:text-[#162417] sm:text-sm"
            >
              登入
            </Link>
          )}
        </div>
      </div>

      {/* RIGHT PANEL — canyon route info */}
      {isPanelOpen && selectedRoute && selectedTrip && (
        <RouteInfoPanel
          route={selectedRoute}
          selectedTrip={selectedTrip}
          onClose={() => setIsPanelOpen(false)}
          panelWidth={panelWidth}
          onWidthChange={setPanelWidth}
          onHoverPoint={setHoveredPoint}
          mobileExpanded={mobilePanelExpanded}
          onMobileExpandedChange={setMobilePanelExpanded}
        >
          {isMobile && selectedTrip.gpx_data && (
            <details key={selectedTrip.id} className="rounded-lg border border-[#D5DEC9]">
              <summary className="cursor-pointer px-3 py-3 text-sm font-medium text-[#4E654D]">海拔高度圖</summary>
              <DynamicElevationChart gpxData={selectedTrip.gpx_data} onHoverPoint={setHoveredPoint}
                activePoint={hoveredPoint} mobileCompact compactMode="sheet" />
            </details>
          )}
          <TripList
            routeName={selectedRoute.name}
            trips={selectedRoute.trip_reports}
            selectedTripId={selectedTrip?.id ?? null}
            onSelect={(tripId) => {
              setHoveredPoint(null);
              setSelectedTripId(tripId);
              void fetchGpxData(tripId);
            }}
          />
        </RouteInfoPanel>
      )}

      {/* DESKTOP: elevation chart bottom-left, below route info panel */}
      {!isMobile && isPanelOpen && selectedTrip?.gpx_data && (
        <ElevationPanel key={selectedTrip.id} gpxData={selectedTrip.gpx_data} onHoverPoint={setHoveredPoint} activePoint={hoveredPoint} rightOffset={panelWidth} />
      )}

      {/* BOTTOM INFO BAR — lightweight about / feedback entry */}
      {showInfoFooter && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[950] pb-safe md:bottom-4 md:left-4 md:right-auto md:max-w-md">
          <div className="pointer-events-auto rounded-xl border border-[#2A3A2A] bg-[#162417]/90 px-4 py-3 text-[#C8D7C5] shadow-lg backdrop-blur-sm">
            <p className="text-sm font-semibold text-[#F2F7EF]">溯溪與溪降探訪紀錄</p>
            <p className="mt-1 text-xs leading-relaxed text-[#C8D7C5] sm:text-sm">
              整理個人的溯溪與溪降 GPX 軌跡及探訪影像，公開供查閱路線、海拔與歷次行程紀錄。
            </p>
            <div className="mt-2 flex flex-col gap-1 text-[11px] text-[#9DB69A] sm:text-xs">
              <p>⚠️ 目前為早期版本（{APP_VERSION}），資料由社群整理，僅供參考。</p>
              <p>
                意見回饋：{" "}
                <a
                  href="mailto:canyonnote@gmail.com"
                  className="text-[#F2F7EF] underline underline-offset-2 hover:text-white"
                >
                  canyonnote@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
