import type { TrackPoint } from "@/lib/gpx";

/** Historical rows use objects; current GPX ingestion stores [lat, lng] tuples. */
export function editTrackPoints(raw: unknown): TrackPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((point) => {
    if (!point || typeof point !== "object") return [];
    const lat = Array.isArray(point) ? point[0] : point.lat;
    const lng = Array.isArray(point) ? point[1] : point.lng;
    const ele = Array.isArray(point) ? point[2] : point.ele;
    if (typeof lat !== "number" || typeof lng !== "number" ||
      !Number.isFinite(lat) || !Number.isFinite(lng) ||
      Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
    // TrackPoint requires elevation; this fallback is for map rendering only.
    return [{ lat, lng, ele: typeof ele === "number" && Number.isFinite(ele) ? ele : 0, time: null }];
  });
}
