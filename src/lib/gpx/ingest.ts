import {
  parseTrackPoints,
  calculateRouteMetrics,
  type TrackPoint,
  type RouteMetrics,
} from "@/lib/gpx";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SimplifiedTrackPoint {
  lat: number;
  lng: number;
  ele: number;
  time: number;
}

export interface Waypoint {
  lat: number;
  lng: number;
  name: string;
  elevation: number | null;
}

export interface GpxIngestResult {
  trackPoints: TrackPoint[];
  simplifiedTrack: SimplifiedTrackPoint[];
  metrics: RouteMetrics;
  waypoints: Waypoint[];
  entryLat: number | null;
  entryLng: number | null;
  exitLat: number | null;
  exitLng: number | null;
  totalDropM: number | null;
  trip_date: string | null;
  error?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_GPX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
const DEFAULT_TARGET_COUNT = 40;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function parseWaypoints(gpxXml: string): Waypoint[] {
  const wpts: Waypoint[] = [];
  const wptRegex =
    /<wpt\s+lat="([\d.-]+)"\s+lon="([\d.-]+)"[^>]*>([\s\S]*?)<\/wpt>/g;
  for (const m of gpxXml.matchAll(wptRegex)) {
    const inner = m[3];
    const nameMatch = inner.match(/<name>([\s\S]*?)<\/name>/);
    const eleMatch = inner.match(/<ele>([\d.-]+)<\/ele>/);
    wpts.push({
      lat: parseFloat(m[1]),
      lng: parseFloat(m[2]),
      name: nameMatch?.[1]?.trim() ?? "",
      elevation: eleMatch ? parseFloat(eleMatch[1]) : null,
    });
  }
  return wpts;
}

function downsampleTrack(
  points: SimplifiedTrackPoint[],
  targetCount = DEFAULT_TARGET_COUNT,
): SimplifiedTrackPoint[] {
  if (points.length <= targetCount) return points;
  const step = Math.floor(points.length / targetCount);
  const result: SimplifiedTrackPoint[] = [];
  for (let i = 0; i < points.length && result.length < targetCount - 1; i += step) {
    result.push(points[i]);
  }
  // Always include last point
  result.push(points[points.length - 1]);
  return result;
}

function toSimplifiedPoints(points: TrackPoint[]): SimplifiedTrackPoint[] {
  return points.map((p) => ({
    lat: p.lat,
    lng: p.lng,
    ele: p.ele,
    time: p.time ? p.time.getTime() : 0,
  }));
}

function makeError(message: string): GpxIngestResult {
  return {
    trackPoints: [],
    simplifiedTrack: [],
    metrics: {
      distanceKm: 0,
      durationMin: 0,
      elevationGain: 0,
      elevationLoss: 0,
      maxElevation: 0,
      minElevation: 0,
      totalDropM: null,
      recordDate: "",
    },
    waypoints: [],
    entryLat: null,
    entryLng: null,
    exitLat: null,
    exitLng: null,
    totalDropM: null,
    trip_date: null,
    error: message,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function parseAndValidateGpx(gpxText: string): GpxIngestResult {
  // Validation: empty string
  if (!gpxText || gpxText.trim().length === 0) {
    return makeError("GPX text is empty");
  }

  // Validation: size limit (50 MB)
  const sizeBytes = new TextEncoder().encode(gpxText).byteLength;
  if (sizeBytes > MAX_GPX_SIZE_BYTES) {
    return makeError(
      `GPX exceeds 50MB limit (${Math.round(sizeBytes / 1024 / 1024)}MB)`,
    );
  }

  // Validation: must be GPX XML
  if (!gpxText.includes("<gpx")) {
    return makeError("Not a valid GPX file (missing <gpx> root element)");
  }

  // Parse track points (reuse from @/lib/gpx)
  const trackPoints = parseTrackPoints(gpxText);

  // Validation: must have track points
  if (trackPoints.length === 0) {
    return makeError("GPX contains no track points");
  }

  // Calculate metrics (reuse from @/lib/gpx)
  const metrics = calculateRouteMetrics(trackPoints);

  // Convert to simplified format and downsample
  const allSimplified = toSimplifiedPoints(trackPoints);
  const simplifiedTrack = downsampleTrack(allSimplified);

  // Parse waypoints
  const waypoints = parseWaypoints(gpxText);

  return {
    trackPoints,
    simplifiedTrack,
    metrics,
    waypoints,
    entryLat: trackPoints.length > 0 ? trackPoints[0].lat : null,
    entryLng: trackPoints.length > 0 ? trackPoints[0].lng : null,
    exitLat: trackPoints.length > 0 ? trackPoints[trackPoints.length - 1].lat : null,
    exitLng: trackPoints.length > 0 ? trackPoints[trackPoints.length - 1].lng : null,
    totalDropM: metrics.totalDropM,
    trip_date: metrics.recordDate || null,
  };
}
