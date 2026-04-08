import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createSupabasePublic, createSupabaseServer } from "@/lib/supabase/server";
import type { Canyon, CanyonWithLatestTrip, CanyonDetail, CanyonSummaryFacts, TripReport } from "@/types/canyon";
import type { Json } from "@/types/database.types";

// ---------------------------------------------------------------------------
// Local types for raw Supabase query results
//
// The generated database.types.ts has `Relationships: []` for the canyons
// table, so TypeScript can't infer the joined trip_reports shape automatically.
// We define an explicit intermediate type and cast the query result.
// ---------------------------------------------------------------------------

type RawTripSummary = {
  id: string;
  trip_date: string;
  simplified_track: Json | null;
  distance_km: number | null;
  duration_min: number | null;
  elevation_gain: number | null;
  v_rating: number | null;
  a_rating: number | null;
  t_rating: string | null;
  water_level: string | null;
};

type RawCanyonWithTrips = Canyon & {
  trip_reports: RawTripSummary[] | null;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Normalize simplified_track from DB (objects or tuples) → [lat, lng][] */
function normalizeTrack(raw: Json | null): [number, number][] | null {
  if (!raw || !Array.isArray(raw) || raw.length === 0) return null;
  const first = raw[0];
  // Already a tuple [lat, lng]
  if (Array.isArray(first)) return raw as [number, number][];
  // Object format {lat, lng, ...} from seed script
  if (typeof first === "object" && first !== null && "lat" in first && "lng" in first) {
    return raw.map((p) => {
      const pt = p as { lat: number; lng: number };
      return [pt.lat, pt.lng] as [number, number];
    });
  }
  return null;
}

// ---------------------------------------------------------------------------
// computeSummaryFacts — pure aggregation, no I/O
// ---------------------------------------------------------------------------

/**
 * Compute aggregated summary facts from a list of trip reports.
 * All rules: AVG for ratings/times, MAX for raps/rappel, AVG for t_rating after Roman-numeral conversion.
 */
export function computeSummaryFacts(trips: TripReport[]): CanyonSummaryFacts {
  if (trips.length === 0) {
    return {
      avg_rating: null, rating_count: 0,
      avg_v_rating: null, avg_a_rating: null, mode_t_rating: null,
      max_raps_count: null, max_longest_rappel_m: null,
      avg_total_drop_m: null, avg_distance_km: null,
      avg_approach_time_min: null, avg_tour_time_min: null, avg_return_time_min: null,
      total_time_min: null,
    };
  }

  const avg = (vals: (number | null)[]): number | null => {
    const nums = vals.filter((v): v is number => v !== null);
    if (nums.length === 0) return null;
    return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
  };

  const max = (vals: (number | null)[]): number | null => {
    const nums = vals.filter((v): v is number => v !== null);
    return nums.length > 0 ? Math.max(...nums) : null;
  };

  const romanToNumber = (value: string | null): number | null => {
    if (!value) return null;
    const normalized = value.trim().toUpperCase();
    const map: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };
    return map[normalized] ?? null;
  };

  const numberToRoman = (value: number | null): string | null => {
    if (value === null) return null;
    const rounded = Math.min(6, Math.max(1, Math.round(value)));
    const map: Record<number, string> = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI" };
    return map[rounded] ?? null;
  };

  const avgApproach = avg(trips.map(t => t.approach_time_min));
  const avgTour = avg(trips.map(t => t.tour_time_min));
  const avgReturn = avg(trips.map(t => t.return_time_min));
  const totalTime = (avgApproach !== null && avgTour !== null && avgReturn !== null)
    ? Math.round((avgApproach + avgTour + avgReturn) * 10) / 10
    : null;

  return {
    avg_rating: avg(trips.map(t => t.rating)),
    rating_count: trips.filter(t => t.rating !== null).length,
    avg_v_rating: avg(trips.map(t => t.v_rating)),
    avg_a_rating: avg(trips.map(t => t.a_rating)),
    mode_t_rating: numberToRoman(avg(trips.map(t => romanToNumber(t.t_rating)))),
    max_raps_count: max(trips.map(t => t.raps_count)),
    max_longest_rappel_m: max(trips.map(t => t.longest_rappel_m)),
    avg_total_drop_m: avg(trips.map((t) =>
      t.max_elevation !== null && t.min_elevation !== null
        ? t.max_elevation - t.min_elevation
        : null
    )),
    avg_distance_km: avg(trips.map(t => t.distance_km)),
    avg_approach_time_min: avgApproach,
    avg_tour_time_min: avgTour,
    avg_return_time_min: avgReturn,
    total_time_min: totalTime,
  };
}

// ---------------------------------------------------------------------------
// Data access functions
// ---------------------------------------------------------------------------

export async function getCanyons(): Promise<CanyonWithLatestTrip[]> {
  const supabase = await createSupabaseServer();

  const { data, error } = await supabase
    .from("canyons")
    .select(`
      *,
      trip_reports (
        id,
        trip_date,
        simplified_track,
        distance_km,
        duration_min,
        elevation_gain,
        v_rating,
        a_rating,
        t_rating,
        water_level
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  if (!data) return [];

  // Cast to our explicit intermediate type so TypeScript knows the shape
  const canyons = data as unknown as RawCanyonWithTrips[];

  // For each canyon, take only the most recent trip report as "latest_trip"
  // Note: gpx_data is NOT included in this query
  return canyons.map((canyon): CanyonWithLatestTrip => {
    const trips = canyon.trip_reports ?? [];
    // Sort by trip_date descending, take the first one
    const latestTrip =
      trips.sort(
        (a, b) =>
          new Date(b.trip_date).getTime() - new Date(a.trip_date).getTime()
      )[0] ?? null;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { trip_reports: _removed, ...canyonFields } = canyon;

    return {
      ...canyonFields,
      latest_trip: latestTrip
        ? {
            id: latestTrip.id,
            trip_date: latestTrip.trip_date,
            simplified_track: normalizeTrack(latestTrip.simplified_track),
            distance_km: latestTrip.distance_km,
            duration_min: latestTrip.duration_min,
            elevation_gain: latestTrip.elevation_gain,
            v_rating: latestTrip.v_rating,
            a_rating: latestTrip.a_rating,
            t_rating: latestTrip.t_rating,
            water_level: latestTrip.water_level,
          }
        : null,
    };
  });
}

const getCanyonBySlugCached = unstable_cache(
  async (slug: string): Promise<CanyonDetail | null> => {
    const supabase = createSupabasePublic();

    const { data, error } = await supabase
      .from("canyons")
      .select(`
        *,
        trip_reports (
          *
        ),
        canyon_waypoints (
          *
        )
      `)
      .eq("slug", slug)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null; // not found
      throw error;
    }

    const detail = data as unknown as CanyonDetail;
    const summary_facts = computeSummaryFacts(detail.trip_reports ?? []);
    return { ...detail, summary_facts };
  },
  ["canyon-by-slug"],
  { revalidate: 60, tags: ["canyon"] }
);

export const getCanyonBySlug = cache(getCanyonBySlugCached);

/**
 * Fetch display names for a list of user IDs.
 * Returns a record of userId -> displayName (or null if not found).
 */
export const getProfileDisplayNames = unstable_cache(
  async (userIds: string[]): Promise<Record<string, string | null>> => {
    if (userIds.length === 0) return {};
    const supabase = createSupabasePublic();
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name")
      .in("id", userIds);
    const rows = (data ?? []) as unknown as { id: string; display_name: string | null }[];
    const result: Record<string, string | null> = {};
    for (const row of rows) {
      result[row.id] = row.display_name ?? null;
    }
    return result;
  },
  ["profile-display-names"],
  { revalidate: 60, tags: ["profiles"] }
);
