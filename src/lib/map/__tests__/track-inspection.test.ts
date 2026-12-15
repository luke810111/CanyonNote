// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { clampSidebarFraction, elevationPoints, nearestTrackPoint } from "../track-inspection";

const gpx = `<gpx><trk><trkseg>
  <trkpt lon="121" lat="24"><ele>100</ele><time>2026-01-01T00:00:00Z</time></trkpt>
  <trkpt lon="121.001" lat="24"><ele>110</ele></trkpt>
</trkseg><trkseg>
  <trkpt lat="25" lon="122"><ele>200</ele></trkpt>
  <trkpt lat="25" lon="122.001"></trkpt>
</trkseg></trk></gpx>`;

describe("shared track inspection", () => {
  it("accepts reordered attributes, retains time and accumulates distance without bridging segments", () => {
    const points = elevationPoints(gpx);
    expect(points).toHaveLength(4);
    expect(points[0].time).toBe("2026-01-01T00:00:00Z");
    expect(points[1].distKm).toBeGreaterThan(0.1);
    expect(points[2].distKm).toBe(points[1].distKm);
    expect(points[2].segment).toBe(1);
    expect(Number.isNaN(points[3].ele)).toBe(true);
  });

  it("selects the recorded endpoint nearest the cursor along a segment", () => {
    const points = elevationPoints(gpx).slice(0, 2);
    const project = (p: typeof points[number]) => ({ x: (p.lng - 121) * 100000, y: 0 });
    expect(nearestTrackPoint(points, project, { x: 80, y: 10 })).toBe(points[1]);
    expect(nearestTrackPoint(points, project, { x: 80, y: 30 })).toBeNull();
  });

  it("does not hit the imaginary line between separate segments", () => {
    const points = elevationPoints(gpx);
    expect(nearestTrackPoint(points, (p) => ({ x: p.lng * 1000, y: p.lat * 1000 }), { x: 121500, y: 24500 })).toBeNull();
  });

  it("handles empty/invalid coordinates", () => {
    expect(elevationPoints("<gpx/>")).toEqual([]);
    expect(elevationPoints('<gpx><trk><trkseg><trkpt lat="bad" lon="121"/></trkseg></trk></gpx>')).toEqual([]);
  });

  it("limits the sidebar to a quarter through two-thirds of the layout", () => {
    expect(clampSidebarFraction(0)).toBe(0.25);
    expect(clampSidebarFraction(0.4)).toBe(0.4);
    expect(clampSidebarFraction(1)).toBe(2 / 3);
  });
});
