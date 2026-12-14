import { formatTripDifficulty } from "@/lib/trips/activity";
import type { ExplorerTripReport } from "@/types/canyon";

export type SummaryTrip = Pick<ExplorerTripReport,
  "id" | "activity_type" | "trip_date" | "v_rating" | "a_rating" | "t_rating" |
  "raps_count" | "longest_rappel_m" | "max_elevation" | "min_elevation" |
  "distance_km" | "elevation_gain" | "elevation_loss" | "approach_time_min" |
  "tour_time_min" | "return_time_min">;

/** No cross-trip averaging, grade conversion, or duration-based grading. */
export function tripSummary(trip: SummaryTrip) {
  return {
    difficulty: formatTripDifficulty(trip),
    elevationRange: trip.max_elevation != null && trip.min_elevation != null
      ? trip.max_elevation - trip.min_elevation : null,
    totalTime: trip.approach_time_min != null && trip.tour_time_min != null && trip.return_time_min != null
      ? trip.approach_time_min + trip.tour_time_min + trip.return_time_min : null,
  };
}
