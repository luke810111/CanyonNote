"use client";

import { useEffect, useState, type CSSProperties } from "react";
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
  media?: Array<{ id: string; lat: number; lng: number; media_type: "photo" | "video" }>;
  onMediaMarkerClick?: (id: string) => void;
  activeMediaId?: string | null;
  focusPoint?: { lat: number; lng: number } | null;
}

// Total chart panel height = chart body + fold handle (32px)
const DESKTOP_CHART_BODY_HEIGHT = 255;
const MOBILE_CHART_BODY_HEIGHT = 196;

export default function RouteMapWithChart({
  gpxData,
  color = "#FF6B35",
  waypoints,
  media,
  onMediaMarkerClick,
  activeMediaId,
  focusPoint,
}: RouteMapWithChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<HoverPoint | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [folded, setFolded] = useState(true);
  const [tileLayerId, setTileLayerId] = useState<TileLayerId>(DEFAULT_TILE_LAYER);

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
    <div className="relative h-full w-full min-w-0 overflow-hidden [&_.leaflet-bottom]:bottom-[var(--map-bottom-inset)]!"
      style={{ "--map-bottom-inset": `${32 + (folded ? 0 : chartBodyHeight)}px` } as CSSProperties}>
      {/* Map — fills the entire container */}
      <DynMap
        gpxData={gpxData}
        className="h-full w-full"
        color={color}
        hoveredPoint={hoveredPoint}
        onHoverPoint={setHoveredPoint}
        tileLayerId={tileLayerId}
        waypoints={waypoints}
        media={media}
        onMediaMarkerClick={onMediaMarkerClick}
        activeMediaId={activeMediaId}
        focusPoint={focusPoint}
      />

      {/* Floating map layer switcher — top left, offset to clear Leaflet zoom control */}
      <div className="absolute left-14 top-3 z-[500]">
        <DynLayerControl value={tileLayerId} onChange={setTileLayerId} />
      </div>

      {/* Elevation chart overlay panel — anchored to bottom of map */}
      <div className="absolute bottom-0 left-0 right-0 z-[500] min-w-0 overflow-hidden">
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
            activePoint={hoveredPoint}
            overlay
            mobileCompact={isMobile}
          />
        </div>

        {/* Fold handle — always visible */}
        <div className="flex h-8 items-center justify-center border-t border-[#B0C4A8] bg-white/82 px-2 backdrop-blur-sm">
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
