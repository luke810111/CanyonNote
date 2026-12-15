"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { elevationPoints, nearestTrackPoint, type ElevationPoint } from "@/lib/map/track-inspection";

interface Props {
  gpxData: string;
  onHoverPoint: (point: ElevationPoint | null) => void;
}

/** Hover on desktop; tap on touch. Map navigation never follows the cursor. */
export default function TrackInspection({ gpxData, onHoverPoint }: Props) {
  const points = useMemo(() => elevationPoints(gpxData), [gpxData]);
  const dragging = useRef(false);
  const map = useMapEvents({
    mousemove(event) {
      if (!window.matchMedia("(hover: hover)").matches || dragging.current) return;
      onHoverPoint(nearestTrackPoint(points, (p) => map.latLngToContainerPoint([p.lat, p.lng]), event.containerPoint));
    },
    mouseout() {
      if (window.matchMedia("(hover: hover)").matches) onHoverPoint(null);
    },
    click(event) {
      onHoverPoint(nearestTrackPoint(points, (p) => map.latLngToContainerPoint([p.lat, p.lng]), event.containerPoint, 22));
    },
    dragstart() { dragging.current = true; onHoverPoint(null); },
    dragend() { dragging.current = false; },
    zoomstart() { onHoverPoint(null); },
  });
  return null;
}

/** Leaflet otherwise keeps stale tile bounds when its flex container is resized. */
export function MapResizeObserver() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}
