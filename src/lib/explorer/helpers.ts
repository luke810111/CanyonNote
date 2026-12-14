import type { ExplorerRoute } from "@/types/canyon";
import type { ActivityFilter } from "@/lib/trips/activity";

/** Filter trips too, so previews, markers and the default GPX obey the filter. */
export function filterRoutesByActivity(routes: ExplorerRoute[], activity: ActivityFilter): ExplorerRoute[] {
  if (activity === "all") return routes;
  return routes.flatMap((route) => {
    const trips = route.trip_reports.filter((trip) => trip.activity_type === activity);
    return trips.length ? [{ ...route, trip_reports: trips, default_trip: trips[0] }] : [];
  });
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Filter routes by name (case-insensitive contains match).
 * Returns routes where name.toLowerCase().includes(query.toLowerCase()).
 * Empty query returns all routes.
 */
export function searchRoutes(routes: ExplorerRoute[], query: string): ExplorerRoute[] {
  const q = query.trim().toLowerCase();
  if (!q) return routes;
  return routes.filter(r => r.name.toLowerCase().includes(q) || r.region.toLowerCase().includes(q));
}

/**
 * Sort routes for the card overview page.
 * Priority: avg rating DESC → latest trip date DESC → name ASC.
 * Null values are treated as lowest priority.
 */
export function sortRoutesForCardOverview(routes: ExplorerRoute[]): ExplorerRoute[] {
  return [...routes].sort((a, b) => {
    const ratingA = a.default_trip?.rating ?? -Infinity;
    const ratingB = b.default_trip?.rating ?? -Infinity;
    if (ratingB !== ratingA) return ratingB - ratingA;

    const dateA = a.default_trip?.trip_date ?? "";
    const dateB = b.default_trip?.trip_date ?? "";
    if (dateB !== dateA) return dateB.localeCompare(dateA);

    return a.name.localeCompare(b.name);
  });
}

/**
 * Get the default track for a route (highest like_count trip's simplified_track).
 * Returns null if the route has no trips with a valid simplified_track.
 */
export function getDefaultTrack(route: ExplorerRoute): [number, number][] | null {
  return route.default_trip?.simplified_track ?? null;
}

export function getTrackMidpoint(track: [number, number][] | null): [number, number] | null {
  if (!track || track.length === 0) return null;
  if (track.length === 1) return track[0];

  const segments: number[] = [];
  let totalDistance = 0;

  for (let i = 1; i < track.length; i++) {
    const prev = track[i - 1];
    const current = track[i];
    const segmentDistance = haversineM(prev[0], prev[1], current[0], current[1]);
    segments.push(segmentDistance);
    totalDistance += segmentDistance;
  }

  if (totalDistance === 0) {
    return track[Math.floor(track.length / 2)] ?? track[0];
  }

  const halfway = totalDistance / 2;
  let traversed = 0;

  for (let i = 1; i < track.length; i++) {
    const segmentDistance = segments[i - 1];
    if (traversed + segmentDistance >= halfway) {
      const prev = track[i - 1];
      const current = track[i];
      const remaining = halfway - traversed;
      const ratio = segmentDistance === 0 ? 0 : remaining / segmentDistance;
      return [
        prev[0] + (current[0] - prev[0]) * ratio,
        prev[1] + (current[1] - prev[1]) * ratio,
      ];
    }
    traversed += segmentDistance;
  }

  return track[track.length - 1];
}

export function getExplorerMarkerPosition(route: ExplorerRoute): [number, number] | null {
  const trackMidpoint = getTrackMidpoint(getDefaultTrack(route));
  if (trackMidpoint) return trackMidpoint;

  if (route.default_trip?.entry_lat != null && route.default_trip.entry_lng != null) {
    return [route.default_trip.entry_lat, route.default_trip.entry_lng];
  }

  return getDefaultTrack(route)?.[0] ?? null;
}

/**
 * Compute total time for a trip: approach + tour + return.
 * Returns null if any component is null.
 */
export function computeTotalTime(trip: { approach_time_min: number | null; tour_time_min: number | null; return_time_min: number | null }): number | null {
  const { approach_time_min, tour_time_min, return_time_min } = trip;
  if (approach_time_min === null || tour_time_min === null || return_time_min === null) return null;
  return approach_time_min + tour_time_min + return_time_min;
}
