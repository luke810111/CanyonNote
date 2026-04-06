import type { TrackPoint } from "@/lib/gpx";

export interface SnapResult {
  index: number;
  point: TrackPoint;
}

/**
 * Find the nearest track point to a given position using Haversine formula.
 * Used for snap-to-track functionality when dragging entry/exit markers.
 */
export function findNearestPoint(
  lat: number,
  lng: number,
  trackPoints: TrackPoint[],
): SnapResult | null {
  if (trackPoints.length === 0) {
    return null;
  }

  let nearestIndex = 0;
  let nearestDistance = Infinity;

  for (let i = 0; i < trackPoints.length; i += 1) {
    const point = trackPoints[i];
    const distance = haversineDistanceM(lat, lng, point.lat, point.lng);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = i;
    }
  }

  return {
    index: nearestIndex,
    point: trackPoints[nearestIndex],
  };
}

/**
 * Calculate distance between two coordinates in meters using Haversine formula.
 */
function haversineDistanceM(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const earthRadiusM = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusM * c;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
