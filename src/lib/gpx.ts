import { gpx as toGeoJsonGpx } from "@tmcw/togeojson";

export interface TrackPoint {
  lat: number;
  lng: number;
  ele: number;
  time: Date | null;
}

export interface GpxWaypoint {
  lat: number;
  lng: number;
  ele: number | null;
  name: string | null;
}

export interface RouteMetrics {
  distanceKm: number;
  durationMin: number;
  elevationGain: number;
  elevationLoss: number;
  maxElevation: number;
  minElevation: number;
  totalDropM: number | null;
  recordDate: string;
}

export type GeoJsonCollection = ReturnType<typeof toGeoJsonGpx>;

export function gpxToGeoJson(gpxData: string): GeoJsonCollection {
  if (typeof DOMParser === "undefined") {
    throw new Error("gpxToGeoJson 必須在瀏覽器端執行");
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(gpxData, "application/xml");
  return toGeoJsonGpx(xmlDoc);
}

export function parseTrackPoints(gpxData: string): TrackPoint[] {
  const trackPoints: TrackPoint[] = [];
  const trkptRegex = /<trkpt\s+lat="([^"]+)"\s+lon="([^"]+)">([\s\S]*?)<\/trkpt>/g;

  for (const match of gpxData.matchAll(trkptRegex)) {
    const lat = Number.parseFloat(match[1]);
    const lng = Number.parseFloat(match[2]);
    const content = match[3];
    const eleMatch = content.match(/<ele>([^<]+)<\/ele>/);
    const timeMatch = content.match(/<time>([^<]+)<\/time>/);

    trackPoints.push({
      lat,
      lng,
      ele: eleMatch ? Number.parseFloat(eleMatch[1]) : 0,
      time: timeMatch ? new Date(timeMatch[1]) : null,
    });
  }

  return trackPoints;
}

/**
 * Parses the GPX file's own embedded <wpt> markers (e.g. rappel points a
 * device/app recorded in the field, like "11-三聯瀑 35m 15m 10m"). These are
 * distinct from CanyonNote's own canyon_waypoints (added via WaypointManager).
 */
export function parseGpxWaypoints(gpxData: string): GpxWaypoint[] {
  const waypoints: GpxWaypoint[] = [];
  const wptRegex = /<wpt\s+lat="([^"]+)"\s+lon="([^"]+)">([\s\S]*?)<\/wpt>/g;

  for (const match of gpxData.matchAll(wptRegex)) {
    const lat = Number.parseFloat(match[1]);
    const lng = Number.parseFloat(match[2]);
    const content = match[3];
    const eleMatch = content.match(/<ele>([^<]+)<\/ele>/);
    const nameMatch = content.match(/<name>([\s\S]*?)<\/name>/);

    waypoints.push({
      lat,
      lng,
      ele: eleMatch ? Number.parseFloat(eleMatch[1]) : null,
      name: nameMatch ? nameMatch[1].trim() : null,
    });
  }

  return waypoints;
}

export function calculateRouteMetrics(points: TrackPoint[]): RouteMetrics {
  if (points.length === 0) {
    return {
      distanceKm: 0,
      durationMin: 0,
      elevationGain: 0,
      elevationLoss: 0,
      maxElevation: 0,
      minElevation: 0,
      totalDropM: null,
      recordDate: "",
    };
  }

  let distanceM = 0;
  let elevationGain = 0;
  let elevationLoss = 0;

  for (let index = 1; index < points.length; index += 1) {
    const previousPoint = points[index - 1];
    const currentPoint = points[index];
    distanceM += haversineDistanceM(previousPoint.lat, previousPoint.lng, currentPoint.lat, currentPoint.lng);

    const elevationDiff = currentPoint.ele - previousPoint.ele;
    if (elevationDiff > 0) {
      elevationGain += elevationDiff;
    } else {
      elevationLoss += Math.abs(elevationDiff);
    }
  }

  const elevations = points.map((point) => point.ele);
  const startTime = points.find((point) => point.time)?.time;
  const endTime = [...points].reverse().find((point) => point.time)?.time;
  const totalDropM = points.length >= 2
    ? Math.round(points[0].ele - points[points.length - 1].ele)
    : null;

  const durationMin = startTime && endTime
    ? Math.max(0, Math.round((endTime.getTime() - startTime.getTime()) / 60000))
    : 0;

  return {
    distanceKm: roundTo(distanceM / 1000, 2),
    durationMin,
    elevationGain: Math.round(elevationGain),
    elevationLoss: Math.round(elevationLoss),
    maxElevation: Math.round(Math.max(...elevations)),
    minElevation: Math.round(Math.min(...elevations)),
    totalDropM,
    recordDate: startTime ? taipeiDate(startTime) : "",
  };
}

const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

function taipeiDate(time: Date): string {
  return new Date(time.getTime() + TAIPEI_OFFSET_MS).toISOString().slice(0, 10);
}

function haversineDistanceM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const earthRadiusM = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusM * c;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
