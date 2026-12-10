import { describe, expect, it } from "vitest";
import { interpolatePositionAtTime } from "@/lib/media/track-position";
import type { TrackPoint } from "@/lib/gpx";

function point(lat: number, lng: number, isoTime: string): TrackPoint {
  return { lat, lng, ele: 0, time: new Date(isoTime) };
}

describe("interpolatePositionAtTime", () => {
  const track: TrackPoint[] = [
    point(22.0, 121.0, "2026-12-07T00:00:00Z"),
    point(22.1, 121.1, "2026-12-07T00:10:00Z"),
    point(22.2, 121.2, "2026-12-07T00:20:00Z"),
  ];

  it("returns the exact point when the time matches", () => {
    const result = interpolatePositionAtTime(track, new Date("2026-12-07T00:10:00Z"));
    expect(result).toEqual({ lat: 22.1, lng: 121.1 });
  });

  it("linearly interpolates between two bracketing points", () => {
    const result = interpolatePositionAtTime(track, new Date("2026-12-07T00:05:00Z"));
    expect(result!.lat).toBeCloseTo(22.05, 5);
    expect(result!.lng).toBeCloseTo(121.05, 5);
  });

  it("returns null before the track start", () => {
    expect(interpolatePositionAtTime(track, new Date("2026-12-06T23:59:59Z"))).toBeNull();
  });

  it("returns null after the track end", () => {
    expect(interpolatePositionAtTime(track, new Date("2026-12-07T00:20:01Z"))).toBeNull();
  });

  it("returns null when no points have timestamps", () => {
    const untimed: TrackPoint[] = [{ lat: 1, lng: 1, ele: 0, time: null }];
    expect(interpolatePositionAtTime(untimed, new Date())).toBeNull();
  });
});
