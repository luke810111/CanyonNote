import type { ExplorerRoute } from "@/types/canyon";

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

/**
 * Compute total time for a trip: approach + tour + return.
 * Returns null if any component is null.
 */
export function computeTotalTime(trip: { approach_time_min: number | null; tour_time_min: number | null; return_time_min: number | null }): number | null {
  const { approach_time_min, tour_time_min, return_time_min } = trip;
  if (approach_time_min === null || tour_time_min === null || return_time_min === null) return null;
  return approach_time_min + tour_time_min + return_time_min;
}
