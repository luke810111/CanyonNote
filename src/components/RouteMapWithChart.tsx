"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import { DEFAULT_TILE_LAYER, type TileLayerId } from "@/lib/tile-layers";
import type { HoverPoint } from "@/components/elevation/ElevationChart";

// ── Dynamic imports (SSR disabled) ─────────────────────────────────────────

const DynMap = dynamic(() => import("@/components/map/MapContainer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
      地圖載入中...
    </div>
  ),
});

const DynChart = dynamic(() => import("@/components/elevation/ElevationChart"), {
  ssr: false,
  loading: () => <div className="h-[192px] w-full bg-white/90" />,
});

const DynLayerControl = dynamic(() => import("@/components/map/MapLayerControl"), {
  ssr: false,
});

// ── Component ──────────────────────────────────────────────────────────────

interface RouteMapWithChartProps {
  gpxData: string;
  color?: string;
  waypoints?: Array<{ id: string; lat: number; lng: number; type: string; name: string | null }>;
}

const ELEVATION_SCALE_OPTIONS = [
  { label: "壓縮", value: 0.75 },
  { label: "預設", value: 1 },
  { label: "放大", value: 1.5 },
];

// Total chart panel height = chart body + fold handle (32px)
const DESKTOP_CHART_BODY_HEIGHT = 255;
const MOBILE_CHART_BODY_HEIGHT = 168;

export default function RouteMapWithChart({ gpxData, color = "#FF6B35", waypoints }: RouteMapWithChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<HoverPoint | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [folded, setFolded] = useState(true);
  const [tileLayerId, setTileLayerId] = useState<TileLayerId>(DEFAULT_TILE_LAYER);
  const [verticalScale, setVerticalScale] = useState(1);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const syncLayout = (matches: boolean) => {
      setIsMobile(matches);
      setFolded(matches);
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

  const chartBodyHeight = isMobile ? MOBILE_CHART_BODY_HEIGHT : DESKTOP_CHART_BODY_HEIGHT;

  return (
    <div className="relative h-full w-full min-w-0 overflow-hidden">
      {/* Map — fills the entire container */}
      <DynMap
        gpxData={gpxData}
        className="h-full w-full"
        color={color}
        hoveredPoint={hoveredPoint}
        tileLayerId={tileLayerId}
        waypoints={waypoints}
      />

      {/* Floating map layer switcher — top left, offset to clear Leaflet zoom control */}
      <div className="absolute left-3 top-3 z-[500] sm:left-14">
        <DynLayerControl value={tileLayerId} onChange={setTileLayerId} />
      </div>

      {/* Elevation chart overlay panel — anchored to bottom of map */}
      <div className={`absolute left-0 right-0 z-[600] min-w-0 overflow-hidden ${isMobile ? "bottom-2 px-2" : "bottom-0"}`}>
        {/* Chart body — slides in/out via max-height transition */}
        <div
          style={{
            maxHeight: folded ? 0 : chartBodyHeight,
            overflow: "hidden",
            transition: "max-height 0.3s ease-in-out",
          }}
        >
          <DynChart
            gpxData={gpxData}
            onHoverPoint={setHoveredPoint}
            overlay
            mobileCompact={isMobile}
            verticalScale={verticalScale}
          />
        </div>

        {/* Fold handle — always visible */}
        <div className={`flex items-center justify-between gap-2 border-t border-[#B0C4A8] bg-white/82 px-2 backdrop-blur-sm ${isMobile ? "rounded-lg py-1.5 shadow-lg" : "h-8"}`}>
          <div className="flex items-center gap-1">
            {ELEVATION_SCALE_OPTIONS.map((option) => {
              const isActive = option.value === verticalScale;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setVerticalScale(option.value)}
                  className={`rounded px-2 py-1 text-[11px] transition-colors sm:text-xs ${
                    isActive
                      ? "bg-[#162417] text-[#F6F4EE]"
                      : "text-[#5D725B] hover:bg-[#EEF4EA] hover:text-[#1D2B1D]"
                  }`}
                  aria-pressed={isActive}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setFolded((f) => !f)}
            aria-label={folded ? "展開海拔高度圖" : "收起海拔高度圖"}
            className="flex items-center gap-1.5 rounded px-3 py-0.5 text-[11px] text-[#5D725B] transition-colors hover:bg-[#EEF4EA] hover:text-[#1D2B1D] sm:text-xs"
          >
            <span
              style={{
                display: "inline-block",
                transition: "transform 0.3s ease-in-out",
                transform: folded ? "rotate(0deg)" : "rotate(180deg)",
                fontSize: "10px",
              }}
            >
              ▲
            </span>
            <span className="font-medium tracking-wide">海拔高度圖</span>
          </button>
        </div>
      </div>
    </div>
  );
}
