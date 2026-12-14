import { describe, expect, it } from "vitest";
import { activityLabel, formatTripDifficulty, isActivityType } from "@/lib/trips/activity";
import { tripSummary, type SummaryTrip } from "@/lib/trips/summary";
import { filterRoutesByActivity, searchRoutes } from "@/lib/explorer/helpers";
import type { ExplorerRoute, ExplorerTripReport } from "@/types/canyon";
import { editTrackPoints } from "@/lib/trips/edit-track";

const trip: SummaryTrip = {
  id: "descent", activity_type: "canyoning", trip_date: "2026-05-17",
  v_rating: 3, a_rating: 4, t_rating: "III", raps_count: 2, longest_rappel_m: 30,
  max_elevation: 800, min_elevation: 500, distance_km: 3,
  elevation_gain: 100, elevation_loss: 400,
  approach_time_min: 20, tour_time_min: 120, return_time_min: 30,
};
const descent = { ...trip, like_count: 10, simplified_track: [[24, 121], [24.1, 121.1]] } as ExplorerTripReport;
const ascent = { ...descent, id: "ascent", activity_type: "river_tracing",
  distance_km: 8, v_rating: null, a_rating: null, t_rating: null,
  simplified_track: [[25, 121], [25.1, 121.1]] } as ExplorerTripReport;
const mixed = { ...ascent, id: "mixed", activity_type: "mixed" };
const unknown = { ...ascent, id: "unknown", activity_type: null };
const route = {
  id: "canyon", slug: "same-canyon", name: "同一條溪", region: "宜蘭",
  trip_reports: [descent, ascent, mixed, unknown], default_trip: descent,
} as ExplorerRoute;

describe("activity classification", () => {
  it.each(["river_tracing", "canyoning", "mixed"])("accepts %s", (value) => {
    expect(isActivityType(value)).toBe(true);
  });
  it.each(["", null, undefined, "hiking", "all", 1])("rejects %s", (value) => {
    expect(isActivityType(value)).toBe(false);
  });
  it("does not silently label unknown records canyoning", () => {
    expect(activityLabel(null)).toBe("未分類");
    expect(activityLabel("river_tracing")).toBe("溯溪");
  });
  it("never converts a descent grade to ascent or mixed", () => {
    expect(formatTripDifficulty(trip)).toBe("V3 A4 III");
    expect(formatTripDifficulty({ ...trip, activity_type: "river_tracing" })).toBe("未評級");
    expect(formatTripDifficulty({ ...trip, activity_type: "mixed" })).toBe("未評級");
    expect(formatTripDifficulty({ ...trip, v_rating: null, a_rating: null, t_rating: null })).toBe("未評級");
  });
});

describe("activity filtering", () => {
  it("filters actual trips and replaces the default GPX, without mutating source", () => {
    const result = filterRoutesByActivity([route], "river_tracing");
    expect(result).toHaveLength(1);
    expect(result[0].trip_reports.map((item) => item.id)).toEqual(["ascent"]);
    expect(result[0].default_trip?.simplified_track).toEqual(ascent.simplified_track);
    expect(route.default_trip?.id).toBe("descent");
    expect(route.trip_reports).toHaveLength(4);
  });
  it("keeps mixed separate and unknown visible only under all", () => {
    expect(filterRoutesByActivity([route], "mixed")[0].trip_reports).toEqual([mixed]);
    expect(filterRoutesByActivity([route], "all")).toEqual([route]);
  });
  it("removes canyons with no matching trip and combines with text search", () => {
    const descentOnly = { ...route, trip_reports: [descent] };
    expect(filterRoutesByActivity([descentOnly], "river_tracing")).toEqual([]);
    expect(filterRoutesByActivity(searchRoutes([route], "找不到"), "river_tracing")).toEqual([]);
    expect(filterRoutesByActivity(searchRoutes([route], "宜蘭"), "river_tracing")).toHaveLength(1);
  });
});

describe("selected-trip summary", () => {
  it("uses only the selected trip, with no averaging or grade rounding", () => {
    expect(tripSummary(trip)).toEqual({ difficulty: "V3 A4 III", elevationRange: 300, totalTime: 170 });
    expect(tripSummary({ ...trip, activity_type: "river_tracing", tour_time_min: 300 }).totalTime).toBe(350);
  });
  it("distinguishes unknown values from zero", () => {
    expect(tripSummary({ ...trip, approach_time_min: null }).totalTime).toBeNull();
    expect(tripSummary({ ...trip, min_elevation: null }).elevationRange).toBeNull();
    expect(tripSummary({ ...trip, approach_time_min: 0, tour_time_min: 0, return_time_min: 0 }).totalTime).toBe(0);
  });
});

describe("edit track compatibility", () => {
  it("accepts tuple and legacy object tracks", () => {
    const expected = [{ lat: 24, lng: 121, ele: 100, time: null }];
    expect(editTrackPoints([[24, 121, 100]])).toEqual(expected);
    expect(editTrackPoints([{ lat: 24, lng: 121, ele: 100 }])).toEqual(expected);
    expect(editTrackPoints([[24, 121]])[0].ele).toBe(0);
  });
  it("drops malformed coordinates instead of crashing Leaflet", () => {
    expect(editTrackPoints([null, {}, [undefined, undefined], [NaN, 121], [91, 121]])).toEqual([]);
    expect(editTrackPoints(null)).toEqual([]);
  });
});
