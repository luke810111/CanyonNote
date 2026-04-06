"use client";

import { useMemo, useCallback } from "react";
import { MapContainer, Polyline, TileLayer, Marker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { findNearestPoint } from "@/lib/utils/snap-to-track";
import type { TrackPoint } from "@/lib/gpx";

interface Position {
  lat: number;
  lng: number;
}

interface DraggableMarkersMapProps {
  trackPoints: TrackPoint[];
  entryPosition: Position;
  exitPosition: Position;
  onPositionChange: (entry: Position, exit: Position) => void;
  className?: string;
}

// Fix Leaflet default icon issue
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = defaultIcon;

const ENTRY_ICON = L.divIcon({
  className: "custom-marker entry-marker",
  html: `<div style="
    width: 24px;
    height: 24px;
    background: #22c55e;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const EXIT_ICON = L.divIcon({
  className: "custom-marker exit-marker",
  html: `<div style="
    width: 24px;
    height: 24px;
    background: #ef4444;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export default function DraggableMarkersMap({
  trackPoints,
  entryPosition,
  exitPosition,
  onPositionChange,
  className,
}: DraggableMarkersMapProps) {
  const track: [number, number][] = useMemo(
    () => trackPoints.map((p) => [p.lat, p.lng]),
    [trackPoints],
  );

  const center = track[0] ?? [24.0, 121.0];

  const bounds = useMemo(() => {
    if (track.length === 0) return undefined;
    const lats = track.map(([lat]) => lat);
    const lngs = track.map(([, lng]) => lng);
    return [
      [Math.min(...lats), Math.min(...lngs)],
      [Math.max(...lats), Math.max(...lngs)],
    ] as [[number, number], [number, number]];
  }, [track]);

  const handleDragEnd = useCallback(
    (markerType: "entry" | "exit") =>
      (event: L.LeafletEvent) => {
        const marker = event.target as L.Marker;
        const newLat = marker.getLatLng().lat;
        const newLng = marker.getLatLng().lng;

        // Snap to nearest track point
        const snapResult = findNearestPoint(newLat, newLng, trackPoints);

        if (snapResult) {
          // Move marker to snapped position
          marker.setLatLng([snapResult.point.lat, snapResult.point.lng]);

          if (markerType === "entry") {
            onPositionChange(
              { lat: snapResult.point.lat, lng: snapResult.point.lng },
              exitPosition,
            );
          } else {
            onPositionChange(
              entryPosition,
              { lat: snapResult.point.lat, lng: snapResult.point.lng },
            );
          }
        }
      },
    [trackPoints, entryPosition, exitPosition, onPositionChange],
  );

  return (
    <MapContainer
      center={center}
      zoom={13}
      className={className}
      scrollWheelZoom={true}
      dragging={true}
      touchZoom={true}
      doubleClickZoom={true}
      boxZoom={true}
      zoomControl={true}
      bounds={bounds}
      boundsOptions={{ padding: [20, 20] }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Polyline
        positions={track}
        pathOptions={{ color: "#FF6B35", weight: 3, opacity: 0.85 }}
      />
      <Marker
        position={[entryPosition.lat, entryPosition.lng]}
        icon={ENTRY_ICON}
        draggable={true}
        eventHandlers={{
          dragend: handleDragEnd("entry"),
        }}
      />
      <Marker
        position={[exitPosition.lat, exitPosition.lng]}
        icon={EXIT_ICON}
        draggable={true}
        eventHandlers={{
          dragend: handleDragEnd("exit"),
        }}
      />
    </MapContainer>
  );
}
