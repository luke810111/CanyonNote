"use client";

import { useMemo, useCallback, useEffect, useRef } from "react";
import { MapContainer, Polyline, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { findNearestPoint } from "@/lib/utils/snap-to-track";
import type { TrackPoint } from "@/lib/gpx";

interface Position {
  lat: number;
  lng: number;
}

export interface DraggableMarkersMapProps {
  trackPoints: TrackPoint[];
  entryPosition: Position;
  exitPosition: Position;
  parkingPosition?: Position | null;
  onPositionChange?: (entry: Position, exit: Position, parking?: Position | null) => void;
  onParkingPositionChange?: (position: Position) => void;
  className?: string;
}

interface FocusOnTrackControlProps {
  trackBounds: L.LatLngBounds | null;
  onFocus: (map: L.Map) => void;
}

interface TrackAutoFitProps {
  trackBounds: L.LatLngBounds | null;
  trackSignature: string;
  onFocus: (map: L.Map) => void;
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

const PARKING_ICON = L.divIcon({
  className: "custom-marker parking-marker",
  html: `<div style="
    width: 28px;
    height: 28px;
    background: #3b82f6;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
  ">🚗</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export default function DraggableMarkersMap({
  trackPoints,
  entryPosition,
  exitPosition,
  parkingPosition,
  onPositionChange,
  onParkingPositionChange,
  className,
}: DraggableMarkersMapProps) {
  const track: [number, number][] = useMemo(
    () => trackPoints.map((p) => [p.lat, p.lng]),
    [trackPoints],
  );

  const center = track[0] ?? [24.0, 121.0];

  const trackBounds = useMemo(() => {
    if (track.length === 0) return null;
    return L.latLngBounds(track);
  }, [track]);

  const trackSignature = useMemo(() => {
    if (!trackBounds || !trackBounds.isValid() || track.length === 0) {
      return "";
    }

    const start = track[0];
    const end = track[track.length - 1];
    return `${track.length}|${trackBounds.toBBoxString()}|${start[0]},${start[1]}|${end[0]},${end[1]}`;
  }, [track, trackBounds]);

  const bounds = useMemo(() => {
    if (track.length === 0) return undefined;
    const lats: number[] = track.map(([lat]) => lat);
    const lngs: number[] = track.map(([, lng]) => lng);

    // Include parking position in bounds if present
    if (parkingPosition) {
      lats.push(parkingPosition.lat);
      lngs.push(parkingPosition.lng);
    }

    return [
      [Math.min(...lats), Math.min(...lngs)],
      [Math.max(...lats), Math.max(...lngs)],
    ] as [[number, number], [number, number]];
  }, [track, parkingPosition]);

  const focusOnTrack = useCallback(
    (map: L.Map) => {
      if (!trackBounds || !trackBounds.isValid()) return;

      const southWest = trackBounds.getSouthWest();
      const northEast = trackBounds.getNorthEast();

      if (southWest.equals(northEast)) {
        map.setView(southWest, Math.max(map.getZoom(), 15));
        return;
      }

      map.fitBounds(trackBounds, { padding: [20, 20], maxZoom: 17 });
    },
    [trackBounds],
  );

  const handleDragEnd = useCallback(
    (markerType: "entry" | "exit" | "parking") =>
      (event: L.LeafletEvent) => {
        const marker = event.target as L.Marker;
        const newLat = marker.getLatLng().lat;
        const newLng = marker.getLatLng().lng;

        // Snap to nearest track point (only for entry/exit, not parking)
        if (markerType !== "parking") {
          const snapResult = findNearestPoint(newLat, newLng, trackPoints);

          if (snapResult) {
            // Move marker to snapped position
            marker.setLatLng([snapResult.point.lat, snapResult.point.lng]);

            if (markerType === "entry") {
              onPositionChange?.(
                { lat: snapResult.point.lat, lng: snapResult.point.lng },
                exitPosition,
                parkingPosition ?? null,
              );
            } else {
              onPositionChange?.(
                entryPosition,
                { lat: snapResult.point.lat, lng: snapResult.point.lng },
                parkingPosition ?? null,
              );
            }
          }
        } else {
          // Parking marker - no snapping, just update position
          onParkingPositionChange?.({ lat: newLat, lng: newLng });
        }
      },
    [trackPoints, entryPosition, exitPosition, parkingPosition, onPositionChange, onParkingPositionChange],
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
      <TrackAutoFit trackBounds={trackBounds} trackSignature={trackSignature} onFocus={focusOnTrack} />
      <FocusOnTrackControl trackBounds={trackBounds} onFocus={focusOnTrack} />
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
      {parkingPosition && (
        <Marker
          position={[parkingPosition.lat, parkingPosition.lng]}
          icon={PARKING_ICON}
          draggable={true}
          eventHandlers={{
            dragend: handleDragEnd("parking"),
          }}
        />
      )}
    </MapContainer>
  );
}

function TrackAutoFit({ trackBounds, trackSignature, onFocus }: TrackAutoFitProps) {
  const map = useMap();
  const previousSignatureRef = useRef<string>("");

  useEffect(() => {
    if (!trackBounds || !trackSignature) {
      previousSignatureRef.current = trackSignature;
      return;
    }

    if (previousSignatureRef.current !== trackSignature) {
      onFocus(map);
      previousSignatureRef.current = trackSignature;
    }
  }, [map, onFocus, trackBounds, trackSignature]);

  return null;
}

function FocusOnTrackControl({ trackBounds, onFocus }: FocusOnTrackControlProps) {
  const map = useMap();
  const controlRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controlElement = controlRef.current;

    if (!controlElement) {
      return;
    }

    L.DomEvent.disableClickPropagation(controlElement);
    L.DomEvent.disableScrollPropagation(controlElement);

    const pointerEvents = ["pointerdown", "touchstart", "touchmove", "touchend"] as const;

    pointerEvents.forEach((eventName) => {
      L.DomEvent.on(controlElement, eventName, L.DomEvent.stopPropagation);
    });

    return () => {
      pointerEvents.forEach((eventName) => {
        L.DomEvent.off(controlElement, eventName, L.DomEvent.stopPropagation);
      });
    };
  }, []);

  if (!trackBounds) {
    return null;
  }

  return (
    <div
      ref={controlRef}
      className="leaflet-top leaflet-right"
    >
      <div className="leaflet-control leaflet-bar shadow-md">
        <button
          type="button"
          aria-label="回到 GPX 軌跡"
          title="回到 GPX 軌跡"
          onClick={() => onFocus(map)}
          className="min-w-[92px] bg-white px-3 py-2 text-xs font-medium text-[#1F331F] transition hover:bg-[#F6F4EE]"
        >
          回到軌跡
        </button>
      </div>
    </div>
  );
}
