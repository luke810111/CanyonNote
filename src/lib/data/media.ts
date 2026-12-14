import { unstable_cache } from "next/cache";
import { createSupabasePublic } from "@/lib/supabase/server";
import type { TripMediaItem } from "@/types/canyon";

function toPublicUrl(filePath: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/trip-media/${filePath}`;
}

/**
 * Fetch published media (photos/videos) for a set of trip reports, grouped
 * by trip_report_id. Unpublished (draft) rows are never returned here — only
 * the owner reviewing in Supabase Studio can see those.
 */
export const getPublishedMediaByTripIds = unstable_cache(
  async (tripReportIds: string[]): Promise<Record<string, TripMediaItem[]>> => {
    if (tripReportIds.length === 0) return {};

    const supabase = createSupabasePublic();
    const { data, error } = await supabase
      .from("media")
      .select("id, trip_report_id, media_type, lat, lng, taken_at, file_path, external_url, caption")
      .in("trip_report_id", tripReportIds)
      .eq("published", true)
      .not("lat", "is", null)
      .not("lng", "is", null)
      .order("taken_at", { ascending: true });

    if (error) throw error;

    const grouped: Record<string, TripMediaItem[]> = {};
    for (const row of data ?? []) {
      if (row.lat === null || row.lng === null) continue;
      const item: TripMediaItem = {
        id: row.id,
        media_type: row.media_type === "video" ? "video" : "photo",
        lat: row.lat,
        lng: row.lng,
        taken_at: row.taken_at,
        file_url: row.file_path ? toPublicUrl(row.file_path) : null,
        external_url: row.external_url,
        caption: row.caption,
      };
      (grouped[row.trip_report_id] ??= []).push(item);
    }
    return grouped;
  },
  ["published-media-by-trip"],
  { revalidate: 60, tags: ["media"] },
);
