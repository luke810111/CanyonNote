import { describe, it, expect } from "vitest";
import type { TripReport } from "@/types/canyon";
import { computeSummaryFacts } from "@/lib/data/canyons";

// ---------------------------------------------------------------------------
// Factory — creates a minimal valid TripReport with all nullable fields null
// Override only what each test cares about.
// ---------------------------------------------------------------------------

function makeTrip(overrides: Partial<TripReport> = {}): TripReport {
  return {
    id: "test-id",
    activity_type: "canyoning",
    created_by: null,
    canyon_id: "canyon-id",
    trip_date: "2024-01-01",
    like_count: 0,
    created_at: "2024-01-01T00:00:00Z",
    notes: null,
    gpx_data: null,
    simplified_track: null,
    shuttle_info: null,
    distance_km: null,
    duration_min: null,
    elevation_gain: null,
    elevation_loss: null,
    max_elevation: null,
    min_elevation: null,
    rating: null,
    v_rating: null,
    a_rating: null,
    t_rating: null,
    raps_count: null,
    longest_rappel_m: null,
    total_drop_m: null,
    approach_time_min: null,
    tour_time_min: null,
    return_time_min: null,
    water_level: null,
    parking_lat: null,
    parking_lng: null,
    entry_lat: null,
    entry_lng: null,
    exit_lat: null,
    exit_lng: null,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("computeSummaryFacts()", () => {
  // 1. Empty array
  it("returns all-null and rating_count=0 for empty array", () => {
    const result = computeSummaryFacts([]);
    expect(result).toEqual({
      avg_rating: null,
      rating_count: 0,
      avg_v_rating: null,
      avg_a_rating: null,
      mode_t_rating: null,
      max_raps_count: null,
      max_longest_rappel_m: null,
      avg_total_drop_m: null,
      avg_distance_km: null,
      avg_approach_time_min: null,
      avg_tour_time_min: null,
      avg_return_time_min: null,
      total_time_min: null,
    });
  });

  // 2. AVG rating correct
  it("averages rating correctly: [5, 4] → 4.5", () => {
    const trips = [makeTrip({ rating: 5 }), makeTrip({ rating: 4 })];
    const result = computeSummaryFacts(trips);
    expect(result.avg_rating).toBe(4.5);
  });

  // 3. MAX raps_count
  it("picks the MAX raps_count: [9, 7] → 9", () => {
    const trips = [makeTrip({ raps_count: 9 }), makeTrip({ raps_count: 7 })];
    const result = computeSummaryFacts(trips);
    expect(result.max_raps_count).toBe(9);
  });

  // 4. MAX longest_rappel_m
  it("picks the MAX longest_rappel_m: [50, 42] → 50", () => {
    const trips = [makeTrip({ longest_rappel_m: 50 }), makeTrip({ longest_rappel_m: 42 })];
    const result = computeSummaryFacts(trips);
    expect(result.max_longest_rappel_m).toBe(50);
  });

  // 5. total_time_min: all three present → sum of avgs
  it("computes total_time_min as sum of approach+tour+return AVGs when all present", () => {
    const trips = [
      makeTrip({ approach_time_min: 30, tour_time_min: 120, return_time_min: 20 }),
      makeTrip({ approach_time_min: 40, tour_time_min: 100, return_time_min: 30 }),
    ];
    const result = computeSummaryFacts(trips);
    // avg approach = 35, avg tour = 110, avg return = 25 → total = 170
    expect(result.avg_approach_time_min).toBe(35);
    expect(result.avg_tour_time_min).toBe(110);
    expect(result.avg_return_time_min).toBe(25);
    expect(result.total_time_min).toBe(170);
  });

  // 6. total_time_min: one null → total is null
  it("sets total_time_min to null when any time component avg is null", () => {
    const trips = [
      makeTrip({ approach_time_min: 30, tour_time_min: 120, return_time_min: null }),
    ];
    const result = computeSummaryFacts(trips);
    expect(result.avg_return_time_min).toBeNull();
    expect(result.total_time_min).toBeNull();
  });

  // 7. mode_t_rating
  it("returns mode of t_rating: ['III', 'III', 'II'] → 'III'", () => {
    const trips = [
      makeTrip({ t_rating: "III" }),
      makeTrip({ t_rating: "III" }),
      makeTrip({ t_rating: "II" }),
    ];
    const result = computeSummaryFacts(trips);
    expect(result.mode_t_rating).toBe("III");
  });

  // 8. rating_count: only non-null entries counted
  it("counts only non-null ratings for rating_count", () => {
    const trips = [
      makeTrip({ rating: 5 }),
      makeTrip({ rating: null }),
      makeTrip({ rating: 3 }),
    ];
    const result = computeSummaryFacts(trips);
    expect(result.rating_count).toBe(2);
    expect(result.avg_rating).toBe(4);
  });

  // Bonus: rounding to 1 decimal place
  it("rounds averages to 1 decimal place", () => {
    const trips = [
      makeTrip({ rating: 5 }),
      makeTrip({ rating: 4 }),
      makeTrip({ rating: 3 }),
    ];
    const result = computeSummaryFacts(trips);
    // 12 / 3 = 4.0
    expect(result.avg_rating).toBe(4);
  });

  it("rounds fractional averages to 1 decimal: [1, 2] → 1.5", () => {
    const trips = [makeTrip({ v_rating: 1 }), makeTrip({ v_rating: 2 })];
    const result = computeSummaryFacts(trips);
    expect(result.avg_v_rating).toBe(1.5);
  });

  // mode_t_rating: all null → null
  it("returns null for mode_t_rating when all t_rating values are null", () => {
    const trips = [makeTrip({ t_rating: null }), makeTrip({ t_rating: null })];
    const result = computeSummaryFacts(trips);
    expect(result.mode_t_rating).toBeNull();
  });

  // max when all null → null
  it("returns null for max_raps_count when all values are null", () => {
    const trips = [makeTrip({ raps_count: null }), makeTrip({ raps_count: null })];
    const result = computeSummaryFacts(trips);
    expect(result.max_raps_count).toBeNull();
  });
});
