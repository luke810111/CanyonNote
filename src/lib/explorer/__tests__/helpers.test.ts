import { describe, it, expect } from "vitest";
import { searchRoutes, getDefaultTrack, computeTotalTime } from "@/lib/explorer/helpers";
import type { ExplorerRoute } from "@/types/canyon";

function makeRoute(name: string, likeCount = 0, track: [number, number][] | null = [[24.0, 121.0]]): ExplorerRoute {
  const trip = {
    id: "trip-1", trip_date: "2024-01-01", like_count: likeCount,
    activity_type: "canyoning", creator_display_name: null,
    simplified_track: track, gpx_data: null,
    parking_lat: null, parking_lng: null, entry_lat: null, entry_lng: null, exit_lat: null, exit_lng: null,
    distance_km: null, duration_min: null, elevation_gain: null, elevation_loss: null,
    max_elevation: null, min_elevation: null, rating: null,
    v_rating: null, a_rating: null, t_rating: null, water_level: null,
    raps_count: null, longest_rappel_m: null,
    approach_time_min: null, tour_time_min: null, return_time_min: null, notes: null,
  };
  return {
    id: "canyon-1", slug: "test-canyon", name, region: "台灣", river_system: null,
    description: null, parking_lat: null, parking_lng: null,
    entry_lat: 24.0, entry_lng: 121.0, exit_lat: 24.0, exit_lng: 121.0,
    trip_reports: [trip], default_trip: trip,
  };
}

describe("searchRoutes()", () => {
  it("returns all routes for empty query", () => {
    const routes = [makeRoute("泰崗溪"), makeRoute("八邊溪")];
    expect(searchRoutes(routes, "")).toHaveLength(2);
  });

  it("filters by case-insensitive contains", () => {
    const routes = [makeRoute("泰崗溪支流"), makeRoute("八邊溪右股")];
    expect(searchRoutes(routes, "泰崗")).toHaveLength(1);
    expect(searchRoutes(routes, "泰崗")[0].name).toBe("泰崗溪支流");
  });

  it("returns empty array when no match", () => {
    const routes = [makeRoute("泰崗溪")];
    expect(searchRoutes(routes, "坪瀨")).toHaveLength(0);
  });
});

describe("getDefaultTrack()", () => {
  it("returns simplified_track from default_trip", () => {
    const track: [number, number][] = [[24.0, 121.0], [24.1, 121.1]];
    const route = makeRoute("test", 5, track);
    expect(getDefaultTrack(route)).toEqual(track);
  });

  it("returns null if default_trip has no track", () => {
    const route = makeRoute("test", 5, null);
    expect(getDefaultTrack(route)).toBeNull();
  });

  it("returns null if default_trip is null", () => {
    const route = makeRoute("test");
    (route as ExplorerRoute).default_trip = null;
    expect(getDefaultTrack(route)).toBeNull();
  });
});

describe("computeTotalTime()", () => {
  it("sums three time components", () => {
    expect(computeTotalTime({ approach_time_min: 30, tour_time_min: 120, return_time_min: 20 })).toBe(170);
  });

  it("returns null if any component is null", () => {
    expect(computeTotalTime({ approach_time_min: 30, tour_time_min: null, return_time_min: 20 })).toBeNull();
  });

  it("returns null if all components are null", () => {
    expect(computeTotalTime({ approach_time_min: null, tour_time_min: null, return_time_min: null })).toBeNull();
  });
});
