import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache: vi.fn((fn: (...args: unknown[]) => unknown) => fn),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabasePublic: vi.fn(),
  createSupabaseServer: vi.fn(),
}));

import { createSupabasePublic, createSupabaseServer } from "@/lib/supabase/server";
import { getExplorerRoutes } from "../explorer";

describe("getExplorerRoutes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should not include gpx_data in trip_reports", async () => {
    const mockTripReport = {
      id: "trip-1",
      trip_date: "2024-01-01",
      like_count: 5,
      simplified_track: null,
      parking_lat: null,
      parking_lng: null,
      entry_lat: null,
      entry_lng: null,
      exit_lat: null,
      exit_lng: null,
      distance_km: 5.0,
      duration_min: 120,
      elevation_gain: 200,
      elevation_loss: 200,
      max_elevation: 1000,
      min_elevation: 800,
      rating: 4,
      v_rating: 3,
      a_rating: 2,
      t_rating: "III",
      water_level: "normal",
      raps_count: 3,
      longest_rappel_m: 20,
      approach_time_min: 30,
      tour_time_min: 60,
      return_time_min: 30,
      notes: null,
      created_by: null,
    };

    const mockCanyon = {
      id: "canyon-1",
      slug: "test-canyon",
      name: "Test Canyon",
      region: "Test Region",
      river_system: null,
      description: null,
      parking_lat: null,
      parking_lng: null,
      entry_lat: 24.0,
      entry_lng: 121.0,
      exit_lat: 24.1,
      exit_lng: 121.1,
      trip_reports: [mockTripReport],
    };

    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === "canyons") {
          return {
            select: vi.fn().mockReturnThis(),
            order: vi.fn().mockResolvedValue({ data: [mockCanyon], error: null }),
          };
        }

        return {
          select: vi.fn().mockReturnThis(),
          in: vi.fn().mockResolvedValue({ data: [], error: null }),
        };
      }),
    };

    vi.mocked(createSupabaseServer).mockResolvedValue(mockSupabase as never);
    vi.mocked(createSupabasePublic).mockReturnValue(mockSupabase as never);

    const routes = await getExplorerRoutes();

    expect(routes).toHaveLength(1);
    expect(routes[0].trip_reports).toHaveLength(1);
    expect(routes[0].trip_reports[0]).not.toHaveProperty("gpx_data");
  });
});
