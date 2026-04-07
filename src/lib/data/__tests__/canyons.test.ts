import { describe, it, expect, vi, beforeEach } from "vitest";
import type { CanyonWithLatestTrip } from "@/types/canyon";

// Must mock BEFORE importing canyons.ts — vi.mock is hoisted automatically.
// This prevents next/headers from being imported in server.ts.
vi.mock("next/cache", () => ({
  unstable_cache: vi.fn((fn: (...args: unknown[]) => unknown) => fn),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabasePublic: vi.fn(),
  createSupabaseServer: vi.fn(),
}));

import { createSupabasePublic, createSupabaseServer } from "@/lib/supabase/server";
import { getCanyons, getCanyonBySlug, getProfileDisplayNames } from "@/lib/data/canyons";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const mockCanyonRow = {
  id: "uuid-1",
  slug: "test-canyon",
  name: "Test Canyon",
  region: "Test Region",
  river_system: null,
  description: "A test canyon",
  parking_lat: null,
  parking_lng: null,
  entry_lat: 25.0,
  entry_lng: 121.0,
  exit_lat: 25.1,
  exit_lng: 121.1,
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
  trip_reports: [
    {
      id: "trip-uuid-1",
      trip_date: "2024-03-01",
      simplified_track: null,
      distance_km: 5.5,
      duration_min: 300,
      elevation_gain: 200,
      v_rating: 3,
      a_rating: 2,
      t_rating: "T2",
      water_level: "medium",
    },
    {
      id: "trip-uuid-2",
      trip_date: "2024-01-15", // older trip
      simplified_track: null,
      distance_km: 5.2,
      duration_min: 280,
      elevation_gain: 195,
      v_rating: 2,
      a_rating: 2,
      t_rating: "T2",
      water_level: "low",
    },
  ],
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

describe("canyons data layer", () => {
  let mockQuery: {
    select: ReturnType<typeof vi.fn>;
    order: ReturnType<typeof vi.fn>;
    eq: ReturnType<typeof vi.fn>;
    single: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
    };

    const mockSupabase = {
      from: vi.fn().mockReturnValue(mockQuery),
    };

    vi.mocked(createSupabaseServer).mockResolvedValue(mockSupabase as never);
    vi.mocked(createSupabasePublic).mockReturnValue(mockSupabase as never);
  });

  // -------------------------------------------------------------------------
  // Type-level tests
  // -------------------------------------------------------------------------

  it("CanyonWithLatestTrip type does not include gpx_data", () => {
    // If this compiles, the type is correct at the TypeScript level.
    type NoGpx = "gpx_data" extends keyof CanyonWithLatestTrip
      ? "has_gpx"
      : "no_gpx";
    const check: NoGpx = "no_gpx";
    expect(check).toBe("no_gpx");
  });

  // -------------------------------------------------------------------------
  // getCanyons()
  // -------------------------------------------------------------------------

  describe("getCanyons()", () => {
    it("returns array of canyons", async () => {
      mockQuery.order.mockResolvedValue({ data: [mockCanyonRow], error: null });

      const result = await getCanyons();

      expect(result).toHaveLength(1);
      expect(result[0].slug).toBe("test-canyon");
    });

    it("picks the most recent trip as latest_trip", async () => {
      mockQuery.order.mockResolvedValue({ data: [mockCanyonRow], error: null });

      const result = await getCanyons();

      // trip-uuid-1 has trip_date 2024-03-01, which is more recent than 2024-01-15
      expect(result[0].latest_trip?.id).toBe("trip-uuid-1");
      expect(result[0].latest_trip?.trip_date).toBe("2024-03-01");
    });

    it("does not include gpx_data in any result item", async () => {
      mockQuery.order.mockResolvedValue({ data: [mockCanyonRow], error: null });

      const result = await getCanyons();

      // gpx_data is excluded from the select query — should not appear at runtime
      expect(result[0]).not.toHaveProperty("gpx_data");
    });

    it("sets latest_trip to null when canyon has no trips", async () => {
      const noTripRow = { ...mockCanyonRow, trip_reports: [] };
      mockQuery.order.mockResolvedValue({ data: [noTripRow], error: null });

      const result = await getCanyons();

      expect(result[0].latest_trip).toBeNull();
    });

    it("returns empty array when Supabase returns null data", async () => {
      mockQuery.order.mockResolvedValue({ data: null, error: null });

      const result = await getCanyons();

      expect(result).toEqual([]);
    });

    it("throws when Supabase returns an error", async () => {
      const dbError = { message: "DB connection failed", code: "500" };
      mockQuery.order.mockResolvedValue({ data: null, error: dbError });

      await expect(getCanyons()).rejects.toMatchObject({ message: "DB connection failed" });
    });
  });

  // -------------------------------------------------------------------------
  // getCanyonBySlug()
  // -------------------------------------------------------------------------

  describe("getCanyonBySlug()", () => {
    const mockDetailRow = {
      ...mockCanyonRow,
      canyon_waypoints: [],
    };

    it("returns null for PGRST116 (row not found)", async () => {
      mockQuery.single.mockResolvedValue({
        data: null,
        error: { code: "PGRST116", message: "Not found" },
      });

      const result = await getCanyonBySlug("nonexistent-slug");

      expect(result).toBeNull();
    });

    it("throws for non-404 errors", async () => {
      mockQuery.single.mockResolvedValue({
        data: null,
        error: { code: "500", message: "Server error" },
      });

      await expect(getCanyonBySlug("any-slug")).rejects.toMatchObject({
        message: "Server error",
      });
    });

    it("returns canyon detail data when found", async () => {
      mockQuery.single.mockResolvedValue({
        data: mockDetailRow,
        error: null,
      });

      const result = await getCanyonBySlug("test-canyon");

      expect(result).not.toBeNull();
      expect(result?.slug).toBe("test-canyon");
    });
  });

  describe("getCanyonBySlug cache() wrapper", () => {
    it("deduplicates identical slug lookups via layered caching", async () => {
      vi.resetModules();

      const cacheSpy = vi.fn((fn: (...args: unknown[]) => unknown) => {
        const memo = new Map<string, unknown>();

        return (...args: unknown[]) => {
          const key = JSON.stringify(args);
          if (!memo.has(key)) {
            memo.set(key, fn(...args));
          }
          return memo.get(key);
        };
      });

      const mockQueryFn = vi.fn().mockResolvedValue({
        data: {
          ...mockCanyonRow,
          canyon_waypoints: [],
        },
        error: null,
      });

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: mockQueryFn,
        }),
      };

      vi.doMock("react", () => ({
        cache: cacheSpy,
      }));

      vi.doMock("next/cache", () => ({
        unstable_cache: vi.fn((fn: (...args: unknown[]) => unknown) => fn),
      }));

      vi.doMock("@/lib/supabase/server", () => ({
        createSupabasePublic: vi.fn().mockReturnValue(mockSupabase),
        createSupabaseServer: vi.fn().mockResolvedValue(mockSupabase),
      }));

      const { getCanyonBySlug: getCachedCanyonBySlug } = await import("../canyons");

      await getCachedCanyonBySlug("test-canyon");
      await getCachedCanyonBySlug("test-canyon");

      // React.cache wraps the unstable_cache result — called once at module init
      expect(cacheSpy).toHaveBeenCalledTimes(1);
      // Only one DB call because React.cache deduplicates
      expect(mockQueryFn).toHaveBeenCalledTimes(1);
    });
  });

  // -------------------------------------------------------------------------
  // getProfileDisplayNames()
  // -------------------------------------------------------------------------

  describe("getProfileDisplayNames()", () => {
    it("returns empty record for empty userIds", async () => {
      const result = await getProfileDisplayNames([]);
      expect(result).toEqual({});
    });

    it("returns Record<string, string | null> for given userIds", async () => {
      const mockProfiles = [
        { id: "user-1", display_name: "Alice" },
        { id: "user-2", display_name: null },
      ];

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnThis(),
          in: vi.fn().mockResolvedValue({ data: mockProfiles, error: null }),
        }),
      };

      vi.mocked(createSupabaseServer).mockResolvedValue(mockSupabase as never);
      vi.mocked(createSupabasePublic).mockReturnValue(mockSupabase as never);

      const result = await getProfileDisplayNames(["user-1", "user-2"]);

      expect(result).toEqual({ "user-1": "Alice", "user-2": null });
    });
  });
});
