"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { ExplorerRoute, ExplorerTripReport } from "@/types/canyon";
import CanyonSummaryFacts from "@/components/canyon/CanyonSummaryFacts";
import ElevationChart from "@/components/elevation/ElevationChart";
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
  panelWidth: number;
  onWidthChange: (width: number) => void;
  onHoverPoint?: (point: { lat: number; lng: number; time: string | null } | null) => void;
  children?: ReactNode;
}

export default function RouteInfoPanel({
  route,
  selectedTrip,
  onClose,
  panelWidth,
  onWidthChange,
  onHoverPoint,
  children,
}: RouteInfoPanelProps) {
  const facts = computeExplorerSummaryFacts(route.trip_reports);
  const resizingRef = useRef(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [elevationExpanded, setElevationExpanded] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const syncLayout = (matches: boolean) => {
      setIsMobile(matches);
      if (!matches) {
        setMobileExpanded(false);
      }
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

  useEffect(() => {
    setMobileExpanded(false);
    setElevationExpanded(false);
  }, [route.id, selectedTrip.id]);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!resizingRef.current) return;
      const nextWidth = Math.min(720, Math.max(320, window.innerWidth - event.clientX));
      onWidthChange(nextWidth);
    };

    const handleMouseUp = () => {
      resizingRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [onWidthChange]);

  // Prefer trip-level coords, fallback to canyon-level
  const parkingLat = selectedTrip.parking_lat ?? route.parking_lat;
  const parkingLng = selectedTrip.parking_lng ?? route.parking_lng;
  const entryLat = selectedTrip.entry_lat ?? route.entry_lat;
  const entryLng = selectedTrip.entry_lng ?? route.entry_lng;
  const exitLat = selectedTrip.exit_lat ?? route.exit_lat;
  const exitLng = selectedTrip.exit_lng ?? route.exit_lng;
  // Collapsed: just enough for drag handle + header (region + name)
  // Expanded: 75svh for full content
  const mobilePanelHeight = mobileExpanded ? "75svh" : "auto";
  const mobilePanelMaxHeight = mobileExpanded ? "75svh" : "none";

  return (
    <div
      className={isMobile
        ? "fixed inset-x-0 bottom-0 z-[1001] flex flex-col overflow-hidden rounded-t-3xl border-t border-[#D5DEC9] bg-[#FFFEF8] shadow-[0_-12px_30px_rgba(17,24,17,0.18)] select-text"
        : "fixed bottom-0 right-0 top-[48px] z-[1001] flex flex-col overflow-y-auto border-l border-[#D5DEC9] bg-[#FFFEF8] shadow-xl select-text"
      }
      style={isMobile
        ? { height: mobilePanelHeight, maxHeight: mobilePanelMaxHeight, transition: "height 0.25s ease, max-height 0.25s ease" }
        : { width: `${panelWidth}px`, maxWidth: "calc(100vw - 48px)" }
      }
    >
      {!isMobile && (
        <div
          className="absolute bottom-0 left-0 top-0 w-2 cursor-col-resize bg-transparent hover:bg-[#D5DEC9]/40"
          onMouseDown={() => {
            resizingRef.current = true;
            document.body.style.cursor = "col-resize";
            document.body.style.userSelect = "none";
          }}
          aria-hidden="true"
        />
      )}
      {isMobile && (
        <div className="shrink-0 flex justify-center pb-1">
          <span className="h-1 w-10 rounded-full bg-[#D5DEC9]" />
        </div>
      )}
      {/* Header — mobile collapsed: region + name only; expanded: full with rating & link */}
      <div
        className={`flex shrink-0 items-center justify-between gap-2 px-4 ${isMobile ? "py-3" : "border-b border-[#E6EDE0] pb-3 pt-4"}`}
        onClick={isMobile ? () => setMobileExpanded((v) => !v) : undefined}
        style={isMobile ? { cursor: "pointer" } : undefined}
      >
        <div className={`min-w-0 flex-1 ${isMobile ? "" : "pl-2"}`}>
          {/* Region + Name — always visible on mobile */}
          <div className="flex items-center gap-2 flex-wrap">
            {route.region && (
              <span className="shrink-0 rounded-full bg-[#E6EDE0] px-2 py-0.5 text-xs font-medium text-[#4E654D]">
                {route.region}
              </span>
            )}
            <h2 className="truncate text-base font-bold leading-tight text-[#1F331F]">{route.name}</h2>
          </div>
          {/* Extra info — only when expanded or desktop */}
          {(!isMobile || mobileExpanded) && (
            <div className="mt-1 flex items-center gap-2 flex-wrap">
              <Link
                href={`/canyons/${route.slug}`}
                className="shrink-0 flex items-center gap-1 rounded-full border border-[#9DB69A] px-2 py-0.5 text-xs font-medium text-[#4E654D] transition hover:bg-[#EEF4EA] hover:text-[#1D2B1D]"
                aria-label={`前往 ${route.name} 溪谷頁`}
                onClick={(e) => e.stopPropagation()}
              >
                <span>↗</span>
                <span>溪谷頁</span>
              </Link>
              {facts.avg_rating !== null && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <StarRating rating={Math.round(facts.avg_rating)} />
                  <span className="text-xs text-[#9EB89B]">{facts.avg_rating} / 5</span>
                </div>
              )}
            </div>
          )}
        </div>
        {/* Right: collapse indicator (mobile) or close button (desktop) */}
        {isMobile ? (
          <span
            className="shrink-0 flex items-center justify-center w-7 h-7 text-[#9EB89B] text-xs"
            style={{
              display: "inline-block",
              transition: "transform 0.25s ease-in-out",
              transform: mobileExpanded ? "rotate(180deg)" : "rotate(0deg)",
            }}
            aria-hidden="true"
          >
            ▲
          </span>
        ) : (
          <button
            onClick={onClose}
            className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full text-[#678264] hover:bg-[#E6EDE0] hover:text-[#1D2B1D] transition-colors text-lg leading-none"
            aria-label="關閉面板"
          >
            ×
          </button>
        )}
      </div>
      {/* Desktop: border-b separator under header */}
      {!isMobile && <div className="shrink-0 h-px bg-[#E6EDE0]" />}

      {/* Content — hidden on mobile when collapsed */}
      <div className={`min-h-0 flex-1 overflow-y-auto px-4 py-3 ${isMobile ? "space-y-3 pb-safe" : "space-y-4"} ${isMobile && !mobileExpanded ? "hidden" : ""}`}>
        {(route.river_system || route.description) && (
          <div className="space-y-1">
            {route.river_system && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4E654D]">
                <span>{route.river_system}</span>
              </div>
            )}
            {route.description && (
              <p className={`text-xs text-[#678264] ${isMobile && !mobileExpanded ? "line-clamp-2" : ""}`}>{route.description}</p>
            )}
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

      {isMobile && selectedTrip.gpx_data && (
        <section className="shrink-0 overflow-hidden border-t border-[#D5DEC9] bg-[#EEF4EA] pb-safe">
          {/* Elevation toggle header */}
          <button
            type="button"
            onClick={() => setElevationExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-left"
            aria-expanded={elevationExpanded}
            aria-label={elevationExpanded ? "收起海拔距離圖" : "展開海拔距離圖"}
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#678264]">海拔距離圖</h3>
            <span
              className="text-[10px] text-[#9EB89B]"
              style={{
                display: "inline-block",
                transition: "transform 0.25s ease-in-out",
                transform: elevationExpanded ? "rotate(180deg)" : "rotate(0deg)",
              }}
              aria-hidden="true"
            >
              ▲
            </span>
          </button>
          {/* Chart body — collapse/expand */}
          <div
            style={{
              maxHeight: elevationExpanded ? "176px" : 0,
              overflow: "hidden",
              transition: "max-height 0.3s ease-in-out",
            }}
          >
            <div className="h-[19svh] min-h-[144px] max-h-[176px] overflow-hidden bg-[#FFFEF8] px-2 py-2">
              <ElevationChart gpxData={selectedTrip.gpx_data} onHoverPoint={onHoverPoint} mobileCompact compactMode="sheet" />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
