import { describe, expect, it } from "vitest";
import { parseAndValidateGpx } from "@/lib/gpx/ingest";

function gpxFromTimes(...times: string[]): string {
  const points = times
    .map((time, i) => `<trkpt lat="24.${100 + i}" lon="121.${100 + i}"><ele>${500 - i}</ele><time>${time}</time></trkpt>`)
    .join("");
  return `<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>${points}</trkseg></trk></gpx>`;
}

describe("trip_date uses Taipei calendar date", () => {
  it("keeps a 07:42 Taipei start on the same local day (UTC is still the previous day)", () => {
    const result = parseAndValidateGpx(gpxFromTimes("2026-05-16T23:42:33Z", "2026-05-17T04:15:07Z"));
    expect(result.trip_date).toBe("2026-05-17");
  });

  it("does not shift a start that is already the same day in UTC and Taipei", () => {
    const result = parseAndValidateGpx(gpxFromTimes("2025-11-09T04:14:54Z", "2025-11-09T06:42:27Z"));
    expect(result.trip_date).toBe("2025-11-09");
  });

  it("uses the Taipei date when a UTC-day-end start is already the next day in Taipei", () => {
    const result = parseAndValidateGpx(gpxFromTimes("2026-12-31T16:30:00Z", "2027-01-01T02:00:00Z"));
    expect(result.trip_date).toBe("2027-01-01");
  });
});
