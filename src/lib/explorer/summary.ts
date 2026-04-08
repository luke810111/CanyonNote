import type { CanyonSummaryFacts, ExplorerTripReport } from "@/types/canyon";

/**
 * Pure client-safe version of computeSummaryFacts that accepts ExplorerTripReport[].
 * Mirrors the logic in src/lib/data/canyons.ts but avoids server-only imports.
 */
export function computeExplorerSummaryFacts(trips: ExplorerTripReport[]): CanyonSummaryFacts {
  if (trips.length === 0) {
    return {
      avg_rating: null,
      rating_count: 0,
      avg_v_rating: null,
      avg_a_rating: null,
      mode_t_rating: null,
      max_raps_count: null,
      max_longest_rappel_m: null,
      avg_total_drop_m: null,
      avg_distance_km: null,
      avg_approach_time_min: null,
      avg_tour_time_min: null,
      avg_return_time_min: null,
      total_time_min: null,
    };
  }

  const avg = (vals: (number | null)[]): number | null => {
    const nums = vals.filter((v): v is number => v !== null);
    if (nums.length === 0) return null;
    return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
  };

  const max = (vals: (number | null)[]): number | null => {
    const nums = vals.filter((v): v is number => v !== null);
    return nums.length > 0 ? Math.max(...nums) : null;
  };

  const romanToNumber = (value: string | null): number | null => {
    if (!value) return null;
    const normalized = value.trim().toUpperCase();
    const map: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };
    return map[normalized] ?? null;
  };

  const numberToRoman = (value: number | null): string | null => {
    if (value === null) return null;
    const rounded = Math.min(6, Math.max(1, Math.round(value)));
    const map: Record<number, string> = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI" };
    return map[rounded] ?? null;
  };

  const avgApproach = avg(trips.map((t) => t.approach_time_min));
  const avgTour = avg(trips.map((t) => t.tour_time_min));
  const avgReturn = avg(trips.map((t) => t.return_time_min));
  const totalTime =
    avgApproach !== null && avgTour !== null && avgReturn !== null
      ? Math.round((avgApproach + avgTour + avgReturn) * 10) / 10
      : null;

  return {
    avg_rating: avg(trips.map((t) => t.rating)),
    rating_count: trips.filter((t) => t.rating !== null).length,
    avg_v_rating: avg(trips.map((t) => t.v_rating)),
    avg_a_rating: avg(trips.map((t) => t.a_rating)),
    mode_t_rating: numberToRoman(avg(trips.map((t) => romanToNumber(t.t_rating)))),
    max_raps_count: max(trips.map((t) => t.raps_count)),
    max_longest_rappel_m: max(trips.map((t) => t.longest_rappel_m)),
    avg_total_drop_m: avg(trips.map((t) =>
      t.max_elevation !== null && t.min_elevation !== null
        ? t.max_elevation - t.min_elevation
        : null
    )),
    avg_distance_km: avg(trips.map((t) => t.distance_km)),
    avg_approach_time_min: avgApproach,
    avg_tour_time_min: avgTour,
    avg_return_time_min: avgReturn,
    total_time_min: totalTime,
  };
}
