import { describe, expect, it } from "vitest";
import { parseGpxWaypoints } from "@/lib/gpx";

describe("parseGpxWaypoints", () => {
  it("parses name, elevation, and position from <wpt> tags", () => {
    const gpx = `<?xml version="1.0"?>
<gpx>
  <wpt lat="22.76042" lon="121.00176">
    <ele>1355</ele>
    <name>01-10m</name>
  </wpt>
  <wpt lat="22.75958" lon="120.98450">
    <ele>707</ele>
    <name>11-三聯瀑 35m 15m 10m</name>
  </wpt>
</gpx>`;

    const result = parseGpxWaypoints(gpx);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ lat: 22.76042, lng: 121.00176, ele: 1355, name: "01-10m" });
    expect(result[1].name).toBe("11-三聯瀑 35m 15m 10m");
  });

  it("returns an empty array when the GPX has no waypoints", () => {
    const gpx = `<gpx><trk><trkseg><trkpt lat="1" lon="2"></trkpt></trkseg></trk></gpx>`;
    expect(parseGpxWaypoints(gpx)).toEqual([]);
  });

  it("handles waypoints missing a name or elevation", () => {
    const gpx = `<gpx><wpt lat="1.5" lon="2.5"></wpt></gpx>`;
    const result = parseGpxWaypoints(gpx);
    expect(result).toEqual([{ lat: 1.5, lng: 2.5, ele: null, name: null }]);
  });
});
