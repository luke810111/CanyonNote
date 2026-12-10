"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer as LeafletMapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

import { gpxToGeoJson } from "@/lib/gpx";
import { TILE_LAYERS, DEFAULT_TILE_LAYER, type TileLayerId } from "@/lib/tile-layers";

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

// ── Media (photo/video) icon ────────────────────────────────────────────────

function makeMediaIcon(mediaType: "photo" | "video") {
  const emoji = mediaType === "video" ? "🎬" : "📷";
  return L.divIcon({
    html: `<div style="font-size:18px;line-height:1;user-select:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));">${emoji}</div>`,
    className: "",
    iconSize: [22, 22],
    iconAnchor: [11, 20],
  });
}

// ── Waypoint icon ──────────────────────────────────────────────────────────

function makeWaypointIcon(type: string) {
  const emoji = type === "waterfall" ? "🏔️"
    : type === "pool" ? "🏊"
    : type === "rappel" ? "🧗"
    : type === "danger" ? "⚠️"
    : type === "parking" ? "🚗"
    : type === "entry" ? "🟢"
    : type === "exit" ? "🔴"
    : "📍";
  return L.divIcon({
    html: `<div style="font-size:16px;line-height:1;user-select:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.4));">${emoji}</div>`,
    className: "",
    iconSize: [20, 20],
    iconAnchor: [10, 20],
  });
}

// ── Component ──────────────────────────────────────────────────────────────

interface CanyonMapProps {
  gpxData: string;
  className?: string;
  color?: string;
  interactive?: boolean;
  hoveredPoint?: { lat: number; lng: number } | null;
  tileLayerId?: TileLayerId;
  waypoints?: Array<{
    id: string;
    lat: number;
    lng: number;
    type: string;
    name: string | null;
  }>;
  media?: Array<{
    id: string;
    lat: number;
    lng: number;
    media_type: "photo" | "video";
  }>;
  onMediaMarkerClick?: (id: string) => void;
  /** When set, the map flies to this position (e.g. a gallery thumbnail was clicked). */
  focusPoint?: { lat: number; lng: number } | null;
}

export default function MapContainer({
  gpxData,
  className,
  color = "#FF6B35",
  interactive = true,
  hoveredPoint,
  tileLayerId,
  waypoints = [],
  media = [],
  onMediaMarkerClick,
  focusPoint,
}: CanyonMapProps) {
  const tileConfig = TILE_LAYERS[tileLayerId ?? DEFAULT_TILE_LAYER];
  const lineCoordinates = useMemo<[number, number][][]>(() => {
    const geoJson = gpxToGeoJson(gpxData);

    return geoJson.features.flatMap((feature) => {
      if (!feature.geometry) return [];

      if (feature.geometry.type === "LineString") {
        return [feature.geometry.coordinates.map((c) => [c[1], c[0]] as [number, number])];
      }

      if (feature.geometry.type === "MultiLineString") {
        return feature.geometry.coordinates.map((line) =>
          line.map((c) => [c[1], c[0]] as [number, number]),
        );
      }

      return [];
    });
  }, [gpxData]);

  const bounds = useMemo<[number, number][] | null>(() => {
    const flattened = lineCoordinates.flat();
    return flattened.length > 0 ? flattened : null;
  }, [lineCoordinates]);

  const center = lineCoordinates[0]?.[0] ?? [24.6, 121.2];

  // Create canyoneer icon once
  const canyoneerIcon = useMemo(() => makeCanyoneerIcon(), []);
  const photoIcon = useMemo(() => makeMediaIcon("photo"), []);
  const videoIcon = useMemo(() => makeMediaIcon("video"), []);

  return (
    <LeafletMapContainer
      center={center}
      zoom={13}
      className={className}
      scrollWheelZoom={interactive}
      dragging={interactive}
      touchZoom={interactive}
      doubleClickZoom={interactive}
      boxZoom={interactive}
      keyboard={interactive}
      zoomControl={interactive}
      attributionControl
    >
      <TileLayer
        key={tileConfig.id}
        attribution={tileConfig.attribution}
        url={tileConfig.url}
        maxZoom={tileConfig.maxZoom}
      />

      {lineCoordinates.map((positions, index) => (
        <Polyline
          key={`${index}-${positions.length}`}
          positions={positions}
          pathOptions={{ color, weight: 5, opacity: 0.85 }}
        />
      ))}

      {bounds ? <FitBounds bounds={bounds} /> : null}

      {focusPoint ? <FlyToFocus point={focusPoint} /> : null}

      {hoveredPoint ? (
        <Marker
          position={[hoveredPoint.lat, hoveredPoint.lng]}
          icon={canyoneerIcon}
          interactive={false}
          zIndexOffset={1000}
        />
      ) : null}

      {waypoints.map((wp) => (
        <Marker
          key={wp.id}
          position={[wp.lat, wp.lng]}
          icon={makeWaypointIcon(wp.type)}
          interactive={false}
          zIndexOffset={500}
        >
          {wp.name && <Popup>{wp.name}</Popup>}
        </Marker>
      ))}

      {media.map((item) => (
        <Marker
          key={item.id}
          position={[item.lat, item.lng]}
          icon={item.media_type === "video" ? videoIcon : photoIcon}
          zIndexOffset={600}
          eventHandlers={{
            click: () => onMediaMarkerClick?.(item.id),
          }}
        />
      ))}
    </LeafletMapContainer>
  );
}

function FitBounds({ bounds }: { bounds: LatLngBoundsExpression }) {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(bounds, { padding: [24, 24] });
  }, [map, bounds]);

  return null;
}

function FlyToFocus({ point }: { point: { lat: number; lng: number } }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point.lat, point.lng]);

  return null;
}
