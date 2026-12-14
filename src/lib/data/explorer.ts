import { unstable_cache } from "next/cache";
import { createSupabasePublic } from "@/lib/supabase/server";
import type { ExplorerRoute, ExplorerTripReport } from "@/types/canyon";

// ---------------------------------------------------------------------------
// Local types for raw Supabase query results (generated types lack join shape)
// ---------------------------------------------------------------------------

type RawExplorerTrip = {
  id: string;
  activity_type: string | null;
  trip_date: string;
  like_count: number;
  simplified_track: unknown;
  parking_lat: number | null;
  parking_lng: number | null;
  entry_lat: number | null;
  entry_lng: number | null;
  exit_lat: number | null;
  exit_lng: number | null;
  distance_km: number | null;
  duration_min: number | null;
  elevation_gain: number | null;
  elevation_loss: number | null;
  max_elevation: number | null;
  min_elevation: number | null;
  rating: number | null;
  v_rating: number | null;
  a_rating: number | null;
  t_rating: string | null;
  water_level: string | null;
  raps_count: number | null;
  longest_rappel_m: number | null;
  approach_time_min: number | null;
  tour_time_min: number | null;
  return_time_min: number | null;
  notes: string | null;
  created_by: string | null;
  profiles: { display_name: string | null } | null;
};

type RawExplorerCanyon = {
  id: string;
  slug: string;
  name: string;
  region: string;
  river_system: string | null;
  description: string | null;
  parking_lat: number | null;
  parking_lng: number | null;
  entry_lat: number;
  entry_lng: number;
  exit_lat: number;
  exit_lng: number;
  trip_reports: RawExplorerTrip[] | null;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Normalize simplified_track from DB format (objects or tuples) → [lat, lng][] */
function normalizeTrack(raw: unknown): [number, number][] | null {
  if (!raw || !Array.isArray(raw) || raw.length === 0) return null;
  const first = (raw as unknown[])[0];
  if (Array.isArray(first)) return raw as [number, number][];
  if (typeof first === "object" && first !== null && "lat" in first && "lng" in first) {
    return (raw as { lat: number; lng: number }[]).map(p => [p.lat, p.lng]);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Data access
// ---------------------------------------------------------------------------

/**
 * Fetch all canyons that have at least one trip_report.
 * Each canyon's trip_reports are sorted by like_count DESC.
 * default_trip = trip_reports[0] (highest like_count).
 * Only canyons with trip_reports are returned (no track = hidden).
 */
export const getExplorerRoutes = unstable_cache(
  async (): Promise<ExplorerRoute[]> => {
  const supabase = createSupabasePublic();

  const { data, error } = await supabase
    .from("canyons")
    .select(`
      id, slug, name, region, river_system, description,
      parking_lat, parking_lng, entry_lat, entry_lng, exit_lat, exit_lng,
      trip_reports (
        id, activity_type, trip_date, like_count, simplified_track,
        parking_lat, parking_lng, entry_lat, entry_lng, exit_lat, exit_lng,
        distance_km, duration_min, elevation_gain, elevation_loss,
        max_elevation, min_elevation, rating, v_rating, a_rating,
        t_rating, water_level, raps_count, longest_rappel_m,
        approach_time_min, tour_time_min, return_time_min, notes,
        created_by
      )
    `)
    .order("name");

  if (error) throw error;
  if (!data) return [];

  const canyons = data as unknown as RawExplorerCanyon[];

  // Collect all unique creator IDs
  const creatorIds = new Set<string>();
  for (const canyon of canyons) {
    for (const trip of canyon.trip_reports ?? []) {
      if (trip.created_by) {
        creatorIds.add(trip.created_by);
      }
    }
  }

  // Fetch creator display names in batch
  const creatorNames: Record<string, string> = {};
  if (creatorIds.size > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, display_name")
      .in("id", Array.from(creatorIds));

    if (profilesData) {
      for (const profile of profilesData as Array<{ id: string; display_name: string | null }>) {
        if (profile.display_name) {
          creatorNames[profile.id] = profile.display_name;
        }
      }
    }
  }

  return canyons
    .map((canyon): ExplorerRoute | null => {
      const rawTrips = canyon.trip_reports ?? [];
      if (rawTrips.length === 0) return null; // no trips → skip

      // Sort trips by like_count DESC, then by trip_date DESC
      const trips: ExplorerTripReport[] = [...rawTrips]
        .sort((a, b) => {
          const likeDiff = b.like_count - a.like_count;
          if (likeDiff !== 0) return likeDiff;
          return b.trip_date.localeCompare(a.trip_date);
        })
        .map((t) => ({
          ...t,
          simplified_track: normalizeTrack(t.simplified_track),
          creator_display_name: t.created_by ? (creatorNames[t.created_by] ?? null) : null,
        } as ExplorerTripReport));

      return {
        id: canyon.id,
        slug: canyon.slug,
        name: canyon.name,
        region: canyon.region,
        river_system: canyon.river_system,
        description: canyon.description,
        parking_lat: canyon.parking_lat,
        parking_lng: canyon.parking_lng,
        entry_lat: canyon.entry_lat,
        entry_lng: canyon.entry_lng,
        exit_lat: canyon.exit_lat,
        exit_lng: canyon.exit_lng,
        trip_reports: trips,
        default_trip: trips[0] ?? null,
      } satisfies ExplorerRoute;
    })
    .filter((r): r is ExplorerRoute => r !== null);
  },
  ["explorer-routes"],
  { revalidate: 60, tags: ["explorer-routes"] }
);
