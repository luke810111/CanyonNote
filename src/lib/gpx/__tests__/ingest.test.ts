import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "fs";
import path from "path";

// Mock @tmcw/togeojson to isolate from DOMParser — only parseTrackPoints
// and calculateRouteMetrics are used, both are pure server-safe functions.
vi.mock("@tmcw/togeojson", () => ({
  gpx: vi.fn(),
}));

import { parseAndValidateGpx } from "../ingest";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const FIXTURE_DIR = path.join(__dirname, "fixtures");

function loadFixture(name: string): string {
  return readFileSync(path.join(FIXTURE_DIR, name), "utf8");
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("parseAndValidateGpx", () => {
  it("parses valid GPX correctly (distance > 0, simplified track exists)", () => {
    const gpxText = loadFixture("valid.gpx");
    const result = parseAndValidateGpx(gpxText);

    expect(result.error).toBeUndefined();
    expect(result.trackPoints).toHaveLength(3);
    expect(result.metrics.distanceKm).toBeGreaterThan(0);
    expect(result.metrics.elevationGain).toBe(0);
    expect(result.metrics.elevationLoss).toBe(70);
    expect(result.simplifiedTrack.length).toBeGreaterThan(0);
    expect(result.trip_date).toBe("2025-10-18");
    expect(result.simplifiedTrack[0]).toMatchObject({
      lat: expect.any(Number),
      lng: expect.any(Number),
      ele: expect.any(Number),
      time: expect.any(Number),
    });
  });

  it("returns null trip_date when GPX track points have no time tag", () => {
    const gpxText = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="vitest">
  <trk>
    <name>No Time Track</name>
    <trkseg>
      <trkpt lat="24.1" lon="121.1"><ele>100</ele></trkpt>
      <trkpt lat="24.2" lon="121.2"><ele>120</ele></trkpt>
    </trkseg>
  </trk>
</gpx>`;

    const result = parseAndValidateGpx(gpxText);

    expect(result.error).toBeUndefined();
    expect(result.trip_date).toBeNull();
  });

  it("rejects empty string (error field has value)", () => {
    const result = parseAndValidateGpx("");

    expect(result.error).toBeDefined();
    expect(result.error).toContain("empty");
    expect(result.trackPoints).toHaveLength(0);
    expect(result.simplifiedTrack).toHaveLength(0);
  });

  it("rejects invalid XML (non-GPX content)", () => {
    const result = parseAndValidateGpx("<html><body>not gpx</body></html>");

    expect(result.error).toBeDefined();
    expect(result.error).toContain("GPX");
  });

  it("rejects GPX with no track points", () => {
    const emptyGpx =
      '<?xml version="1.0"?><gpx version="1.1"><trk><trkseg></trkseg></trk></gpx>';
    const result = parseAndValidateGpx(emptyGpx);

    expect(result.error).toBeDefined();
    expect(result.error).toContain("no track points");
    expect(result.trackPoints).toHaveLength(0);
  });
});
