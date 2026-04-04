"use client";

import { useState } from "react";
import { MapContainer, TileLayer, Polyline } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

import { TILE_LAYERS, DEFAULT_TILE_LAYER, type TileLayerId } from "@/lib/tile-layers";
import MapLayerControl from "@/components/map/MapLayerControl";
import { getDefaultTrack } from "@/lib/explorer/helpers";
import type { ExplorerRoute } from "@/types/canyon";

interface ExplorerMapProps {
  routes: ExplorerRoute[];
  selectedRouteId: string | null;
  selectedTrack: [number, number][] | null;
  onRouteClick: (route: ExplorerRoute) => void;
}

export default function ExplorerMap({
  routes,
  selectedRouteId,
  selectedTrack,
  onRouteClick,
}: ExplorerMapProps) {
  const [tileLayerId, setTileLayerId] = useState<TileLayerId>(DEFAULT_TILE_LAYER);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);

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
        bounds={initialBounds}
        boundsOptions={{ padding: [24, 24] }}
      >
        <TileLayer
          key={tileLayerId}
          attribution={tileConfig.attribution}
          url={tileConfig.url}
          maxZoom={tileConfig.maxZoom}
        />

        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          const isHovered = route.id === hoveredRouteId && !isSelected;

          // Show selectedTrack for the active route (may differ from default)
          const track = isSelected
            ? (selectedTrack ?? getDefaultTrack(route))
            : getDefaultTrack(route);

          if (!track || track.length === 0) return null;

          const color = isSelected ? "#FFD700" : isHovered ? "#aaa" : "#888";
          const weight = isSelected ? 4 : isHovered ? 3 : 2;
          const opacity = isSelected ? 1 : 0.6;

          return (
            <Polyline
              key={`${route.id}-${isSelected ? "sel" : "def"}`}
              positions={track}
              pathOptions={{ color, weight, opacity }}
              eventHandlers={{
                click: () => onRouteClick(route),
                mouseover: () => setHoveredRouteId(route.id),
                mouseout: () => setHoveredRouteId(null),
              }}
            />
          );
        })}
      </MapContainer>

      {/* Tile layer picker — rendered above the Leaflet container */}
      <div className="absolute top-14 right-3 z-[1000]">
        <MapLayerControl value={tileLayerId} onChange={setTileLayerId} />
      </div>
    </div>
  );
}
