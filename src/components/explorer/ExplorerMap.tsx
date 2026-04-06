"use client";

import React, { useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, ZoomControl } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

import { TILE_LAYERS, DEFAULT_TILE_LAYER, type TileLayerId } from "@/lib/tile-layers";
import MapLayerControl from "@/components/map/MapLayerControl";
import { getDefaultTrack } from "@/lib/explorer/helpers";
import type { ExplorerRoute } from "@/types/canyon";
import type { HoverPoint } from "@/components/elevation/ElevationChart";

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
}

export default function ExplorerMap({
  routes,
  selectedRouteId,
  selectedTrack,
  onRouteClick,
  hoveredPoint,
}: ExplorerMapProps) {
  const [tileLayerId, setTileLayerId] = useState<TileLayerId>(DEFAULT_TILE_LAYER);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const canyoneerIcon = useMemo(() => makeCanyoneerIcon(), []);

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
        <TileLayer
          key={tileLayerId}
          attribution={tileConfig.attribution}
          url={tileConfig.url}
          maxZoom={tileConfig.maxZoom}
        />

        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          const isHovered = route.id === hoveredRouteId && !isSelected;

          // Determine circle marker position: entry point preferred, fallback to track start
          const entryPoint: [number, number] | null =
            route.entry_lat != null && route.entry_lng != null
              ? [route.entry_lat, route.entry_lng]
              : (getDefaultTrack(route)?.[0] ?? null);

          if (!entryPoint) return null;

          const circleColor = isSelected ? "#E8003D" : isHovered ? "#FFD700" : "#1A6DD4";
          const circleRadius = isSelected || isHovered ? 10 : 8;

          // Show polyline track only when selected
          const track = isSelected ? (selectedTrack ?? getDefaultTrack(route)) : null;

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
                />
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
