export interface ElevationPoint {
  lat: number;
  lng: number;
  time: string | null;
  ele: number;
  distKm: number;
  slope: number;
  segment: number;
}

function distance(a: ElevationPoint, b: ElevationPoint): number {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Shared source for the chart and map: never connect separate GPX segments. */
export function elevationPoints(gpx: string): ElevationPoint[] {
  const doc = new DOMParser().parseFromString(gpx, "application/xml");
  const points: ElevationPoint[] = [];
  let distKm = 0;
  Array.from(doc.getElementsByTagName("trkseg")).forEach((segment, segmentIndex) => {
    let previous: ElevationPoint | undefined;
    for (const node of Array.from(segment.getElementsByTagName("trkpt"))) {
      const lat = Number(node.getAttribute("lat"));
      const lng = Number(node.getAttribute("lon"));
      const elevation = node.getElementsByTagName("ele")[0]?.textContent;
      if (!node.hasAttribute("lat") || !node.hasAttribute("lon") || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const point: ElevationPoint = {
        lat, lng, ele: elevation ? Number(elevation) : NaN,
        time: node.getElementsByTagName("time")[0]?.textContent ?? null,
        distKm, slope: 0, segment: segmentIndex,
      };
      const km = previous ? distance(previous, point) : 0;
      distKm += km;
      point.distKm = distKm;
      if (previous && km > 0 && Number.isFinite(point.ele) && Number.isFinite(previous.ele)) {
        point.slope = Math.max(-100, Math.min(100, (point.ele - previous.ele) / (km * 10)));
      }
      points.push(point);
      previous = point;
    }
  });
  return points;
}

/** Find an actual recorded point using a wide screen-pixel hit area, not degrees. */
export function nearestTrackPoint(
  points: ElevationPoint[],
  project: (point: ElevationPoint) => { x: number; y: number },
  cursor: { x: number; y: number },
  radius = 14,
): ElevationPoint | null {
  let nearest: ElevationPoint | null = null;
  let best = radius * radius;
  for (let i = 0; i < points.length; i++) {
    const a = project(points[i]);
    const next = points[i + 1];
    const b = next && next.segment === points[i].segment ? project(next) : a;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((cursor.x - a.x) * dx + (cursor.y - a.y) * dy) / length)) : 0;
    const squared = (cursor.x - a.x - t * dx) ** 2 + (cursor.y - a.y - t * dy) ** 2;
    if (squared < best) {
      best = squared;
      nearest = next && t > 0.5 ? next : points[i];
    }
  }
  return nearest;
}

export const MIN_SIDEBAR_FRACTION = 0.25;
export const MAX_SIDEBAR_FRACTION = 2 / 3;
export function clampSidebarFraction(value: number): number {
  return Math.max(MIN_SIDEBAR_FRACTION, Math.min(MAX_SIDEBAR_FRACTION, value));
}
