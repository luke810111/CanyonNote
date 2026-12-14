import type { Database } from "@/types/database.types";
import type { ReviewDatabase } from "@/lib/routes/schema";

export type Canyon = Database["public"]["Tables"]["canyons"]["Row"];
export type TripReport = ReviewDatabase["public"]["Tables"]["trip_reports"]["Row"];
export type TripReportWithProfile = TripReport & {
  profiles: { display_name: string | null } | null;
};
export type CanyonWaypoint = Database["public"]["Tables"]["canyon_waypoints"]["Row"];
export type TripAnnotation = Database["public"]["Tables"]["trip_annotations"]["Row"];

/** A published photo/video, time-matched to a point along a trip's GPX track. */
export interface TripMediaItem {
    id: string;
    media_type: "photo" | "video";
    lat: number;
    lng: number;
    taken_at: string | null;
    /** Public Supabase Storage URL — set for photos only. */
    file_url: string | null;
    /** Google Drive share link — set for videos only. */
    external_url: string | null;
    caption: string | null;
}

export interface CanyonWithLatestTrip {
    id: string;
    slug: string;
    name: string;
    region: string;
    river_system: string | null;
    description: string | null;
    parking_lat: number | null;
    parking_lng: number | null;
    entry_lat: number | null;
    entry_lng: number | null;
    exit_lat: number | null;
    exit_lng: number | null;
    created_at: string;
    updated_at: string;
    latest_trip: {
        id: string;
        trip_date: string;
        simplified_track: [number, number][] | null;
        distance_km: number | null;
        duration_min: number | null;
        elevation_gain: number | null;
        v_rating: number | null;
        a_rating: number | null;
        t_rating: string | null;
        water_level: string | null;
    } | null;
}

export interface CanyonDetail extends Canyon {
    trip_reports: TripReport[];
    canyon_waypoints: CanyonWaypoint[];
    summary_facts: CanyonSummaryFacts;
}

/** Aggregated summary facts computed from all trip_reports for a canyon */
export interface CanyonSummaryFacts {
    // Rating: AVG of rating across reports, null if none
    avg_rating: number | null;
    rating_count: number;

    // V-A-T: averaged from V-A-T ratings across reports
    avg_v_rating: number | null;
    avg_a_rating: number | null;
    mode_t_rating: string | null;

    // Raps: MAX across reports (safety-oriented)
    max_raps_count: number | null;

    // Longest rappel: MAX across reports (safety-oriented)
    max_longest_rappel_m: number | null;

    // Route scale: AVG across reports
    avg_total_drop_m: number | null;
    avg_distance_km: number | null;

    // Time splits: AVG across reports (null if insufficient data)
    avg_approach_time_min: number | null;
    avg_tour_time_min: number | null;
    avg_return_time_min: number | null;

    // Total time: approach + tour + return, null if any is missing
    total_time_min: number | null;
}

// ─── Explorer View Models ─────────────────────────────────────────────────────

/** A single trip report as used in the fullscreen explorer */
export interface ExplorerTripReport {
    id: string;
    activity_type: string | null;
    trip_date: string;
    like_count: number;
    creator_display_name: string | null;
    simplified_track: [number, number][] | null;
    gpx_data?: string | null;
    // Per-trip location overrides
    parking_lat: number | null;
    parking_lng: number | null;
    entry_lat: number | null;
    entry_lng: number | null;
    exit_lat: number | null;
    exit_lng: number | null;
    // Route stats
    distance_km: number | null;
    duration_min: number | null;
    elevation_gain: number | null;
    elevation_loss: number | null;
    max_elevation: number | null;
    min_elevation: number | null;
    // Trip ratings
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
}

/** A canyon with all its trip reports, sorted by like_count DESC.
 * Used for the fullscreen explorer map — contains preselected default track. */
export interface ExplorerRoute {
    // Canyon identity
    id: string;
    slug: string;
    name: string;
    region: string;
    river_system: string | null;
    description: string | null;
    // Canyon-level fallback coordinates
    parking_lat: number | null;
    parking_lng: number | null;
    entry_lat: number | null;
    entry_lng: number | null;
    exit_lat: number | null;
    exit_lng: number | null;
    // All trip reports sorted by like_count DESC
    trip_reports: ExplorerTripReport[];
    // Convenience: the default selected trip (trip_reports[0] — highest like_count)
    default_trip: ExplorerTripReport | null;
}
