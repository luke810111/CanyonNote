"use client";

import { useMemo } from "react";
import { MapContainer, Polyline, TileLayer } from "react-leaflet";

interface SimplifiedTrackMapProps {
  track: [number, number][];
  className?: string;
}

export default function SimplifiedTrackMap({ track, className }: SimplifiedTrackMapProps) {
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

  return (
    <MapContainer
      center={center}
      zoom={13}
      className={className}
      scrollWheelZoom={false}
      dragging={false}
      touchZoom={false}
      doubleClickZoom={false}
      boxZoom={false}
      keyboard={false}
      zoomControl={false}
      attributionControl={false}
      bounds={bounds}
      boundsOptions={{ padding: [8, 8] }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Polyline
        positions={track}
        pathOptions={{ color: "#FF6B35", weight: 3, opacity: 0.85 }}
      />
    </MapContainer>
  );
}
