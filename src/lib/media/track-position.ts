import type { TrackPoint } from "@/lib/gpx";

export interface InterpolatedPosition {
  lat: number;
  lng: number;
}

/**
 * Interpolates a lat/lng position along a time-ordered GPX track for a given
 * timestamp. Returns null when the timestamp falls outside the track's
 * recorded time range, since we don't want to guess a position for media
 * captured before/after the recording (e.g. parking lot shots).
 */
export function interpolatePositionAtTime(
  points: TrackPoint[],
  targetTime: Date,
): InterpolatedPosition | null {
  const timed = points.filter(
    (point): point is TrackPoint & { time: Date } => point.time !== null,
  );
  if (timed.length === 0) return null;

  const target = targetTime.getTime();
  const first = timed[0].time.getTime();
  const last = timed[timed.length - 1].time.getTime();

  if (target < first || target > last) return null;

  // Binary search for the first point with time >= target.
  let lo = 0;
  let hi = timed.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (timed[mid].time.getTime() < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  const after = timed[lo];
  if (lo === 0 || after.time.getTime() === target) {
    return { lat: after.lat, lng: after.lng };
  }

  const before = timed[lo - 1];
  const span = after.time.getTime() - before.time.getTime();
  const ratio = span === 0 ? 0 : (target - before.time.getTime()) / span;

  return {
    lat: before.lat + (after.lat - before.lat) * ratio,
    lng: before.lng + (after.lng - before.lng) * ratio,
  };
}
