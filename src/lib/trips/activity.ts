export const ACTIVITY_TYPES = ["river_tracing", "canyoning", "mixed"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export type ActivityFilter = ActivityType | "all";

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  river_tracing: "溯溪",
  canyoning: "溪降",
  mixed: "混合",
};

export const ACTIVITY_HELP =
  "依主要活動手動選擇：溯溪以逆流上溯為主，少量垂降或原路返回仍可選溯溪；溪降以順流下降為主，接近路段爬升不算混合；混合表示同次行程結合兩段主要的溯溪與溪降活動。";

export function isActivityType(value: unknown): value is ActivityType {
  return ACTIVITY_TYPES.some((type) => type === value);
}

export function activityLabel(value: unknown): string {
  return isActivityType(value) ? ACTIVITY_LABELS[value] : "未分類";
}

/** V/A/commitment describes the recorded descent, never an inferred ascent grade. */
export function formatTripDifficulty(trip: {
  activity_type?: string | null;
  v_rating: number | null;
  a_rating: number | null;
  t_rating: string | null;
}): string {
  if (trip.activity_type !== "canyoning") return "未評級";
  const parts = [
    trip.v_rating != null ? `V${trip.v_rating}` : null,
    trip.a_rating != null ? `A${trip.a_rating}` : null,
    trip.t_rating || null,
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : "未評級";
}
