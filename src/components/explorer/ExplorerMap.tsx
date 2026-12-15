"use client";

import React, { useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, ZoomControl, Tooltip } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

import { TILE_LAYERS, DEFAULT_TILE_LAYER, type TileLayerId } from "@/lib/tile-layers";
import MapLayerControl from "@/components/map/MapLayerControl";
import { getDefaultTrack, getExplorerMarkerPosition } from "@/lib/explorer/helpers";
import type { ExplorerRoute } from "@/types/canyon";
import type { HoverPoint } from "@/components/elevation/ElevationChart";
import TrackInspection from "@/components/map/TrackInspection";
import { elevationPoints } from "@/lib/map/track-inspection";

// ── Canyoneering marker icon ───────────────────────────────────────────────

function makeCanyoneerIcon() {
  return L.divIcon({
    html: `<div style="
      line-height: 1;
      user-select: none;
      pointer-events: none;
      filter: drop-shadow(0 1px 2px rgba(0,0,0,0.5));
    "><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 30" width="24" height="28" fill="#1A6DD4">
      <line x1="20" y1="0" x2="20" y2="30" stroke="#555" stroke-width="1.2" stroke-dasharray="3 2" fill="none"/>
      <circle cx="13" cy="3.5" r="5"/>
      <path d="M19.5 6 L13 8" stroke="#1A6DD4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M13 8 L9 13" stroke="#1A6DD4" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M9 13 L6 11" stroke="#1A6DD4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M9 13 L4 18" stroke="#1A6DD4" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M9 13 L13 19" stroke="#1A6DD4" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M13 19 L10 25" stroke="#1A6DD4" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M13 19 L17 24" stroke="#1A6DD4" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    </svg></div>`,
    className: "",
    iconSize: [24, 28],
    iconAnchor: [12, 14],
  });
}

interface ExplorerMapProps {
  routes: ExplorerRoute[];
  selectedRouteId: string | null;
  selectedTrack: [number, number][] | null;
  onRouteClick: (route: ExplorerRoute) => void;
  hoveredPoint?: HoverPoint | null;
  gpxData?: string | null;
  onHoverPoint?: (point: HoverPoint | null) => void;
}

export default function ExplorerMap({
  routes,
  selectedRouteId,
  selectedTrack,
  onRouteClick,
  hoveredPoint,
  gpxData,
  onHoverPoint,
}: ExplorerMapProps) {
  const [tileLayerId, setTileLayerId] = useState<TileLayerId>(DEFAULT_TILE_LAYER);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const canyoneerIcon = useMemo(() => makeCanyoneerIcon(), []);
  const fullTrack = useMemo(() => {
    if (!gpxData) return null;
    const segments: [number, number][][] = [];
    for (const point of elevationPoints(gpxData)) {
      (segments[point.segment] ??= []).push([point.lat, point.lng]);
    }
    return segments.filter((segment) => segment.length > 0);
  }, [gpxData]);

  const tileConfig = TILE_LAYERS[tileLayerId];

  // Compute initial map bounds to fit all tracks
  const allPoints: [number, number][] = routes.flatMap(
    (r) => getDefaultTrack(r) ?? [],
  );
  const initialBounds: LatLngBoundsExpression | undefined =
    allPoints.length > 0 ? allPoints : undefined;

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[23.5, 121.0]}
        zoom={8}
        className="h-full w-full"
        scrollWheelZoom
        zoomControl={false}
        bounds={initialBounds}
        boundsOptions={{ padding: [24, 24] }}
      >
        <ZoomControl position="bottomright" />
        {gpxData && onHoverPoint && <TrackInspection gpxData={gpxData} onHoverPoint={onHoverPoint} />}
        <TileLayer
          key={tileLayerId}
          attribution={tileConfig.attribution}
          url={tileConfig.url}
          maxZoom={tileConfig.maxZoom}
        />

        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          const isHovered = route.id === hoveredRouteId && !isSelected;

          const entryPoint = getExplorerMarkerPosition(route);

          if (!entryPoint) return null;

          const circleColor = isSelected ? "#E8003D" : isHovered ? "#FFD700" : "#1A6DD4";
          const circleRadius = isSelected || isHovered ? 10 : 8;

          // Show polyline track only when selected
          const track = isSelected ? (fullTrack?.length ? fullTrack : selectedTrack ?? getDefaultTrack(route)) : null;

          return (
            <React.Fragment key={route.id}>
              {/* Show circle only when NOT selected — only show track when selected */}
              {!isSelected && (
                <CircleMarker
                  center={entryPoint}
                  radius={circleRadius}
                  pathOptions={{
                    color: circleColor,
                    fillColor: circleColor,
                    fillOpacity: 0.8,
                    weight: 2,
                  }}
                  eventHandlers={{
                    click: () => onRouteClick(route),
                    mouseover: () => setHoveredRouteId(route.id),
                    mouseout: () => setHoveredRouteId(null),
                  }}
                >
                  <Tooltip>{route.name} · 點選預覽路線</Tooltip>
                </CircleMarker>
              )}
              {isSelected && track && track.length > 0 && (
                <Polyline
                  positions={track}
                  pathOptions={{ color: "#E8003D", weight: 4, opacity: 0.9 }}
                />
              )}
            </React.Fragment>
          );
        })}

        {hoveredPoint ? (
          <Marker
            position={[hoveredPoint.lat, hoveredPoint.lng]}
            icon={canyoneerIcon}
            interactive={false}
            zIndexOffset={1000}
          />
        ) : null}
      </MapContainer>

      {/* Tile layer picker — left side below header, away from right panel */}
      <div className="absolute top-14 left-3 z-[1000]">
        <MapLayerControl value={tileLayerId} onChange={setTileLayerId} />
      </div>
    </div>
  );
}
