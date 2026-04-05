"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseAndValidateGpx } from "@/lib/gpx/ingest";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ContributionActionState = {
  error: string | null;
};

export const initialContributionState: ContributionActionState = {
  error: null,
};

// ---------------------------------------------------------------------------
// Supabase client (same pattern as @/lib/auth/actions)
// ---------------------------------------------------------------------------

async function createSupabaseActionClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options: CookieOptions }[],
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Ignore cookie writes in unsupported contexts.
          }
        },
      },
    },
  );
}

// ---------------------------------------------------------------------------
// Action
// ---------------------------------------------------------------------------

export async function submitTripReportAction(
  _prev: ContributionActionState,
  formData: FormData,
): Promise<ContributionActionState> {
  const supabase = await createSupabaseActionClient();

  // ---------- auth ----------
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "請先登入。" };
  }

  // ---------- extract fields ----------
  const canyon_id = String(formData.get("canyon_id") ?? "").trim();
  const trip_date = String(formData.get("trip_date") ?? "").trim();
  const gpx_text = String(formData.get("gpx_text") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const water_level =
    String(formData.get("water_level") ?? "").trim() || null;
  const v_rating_raw = String(formData.get("v_rating") ?? "").trim();
  const a_rating_raw = String(formData.get("a_rating") ?? "").trim();
  const t_rating = String(formData.get("t_rating") ?? "").trim() || null;

  // ---------- validate required ----------
  if (!canyon_id || !trip_date || !gpx_text) {
    return { error: "溪谷、探訪日期與 GPX 檔案為必填。" };
  }

  // ---------- optional numeric ratings ----------
  const v_rating = v_rating_raw ? Number(v_rating_raw) : null;
  const a_rating = a_rating_raw ? Number(a_rating_raw) : null;

  if (
    v_rating !== null &&
    (Number.isNaN(v_rating) || v_rating < 1 || v_rating > 7)
  ) {
    return { error: "V 等級應為 1–7。" };
  }
  if (
    a_rating !== null &&
    (Number.isNaN(a_rating) || a_rating < 1 || a_rating > 7)
  ) {
    return { error: "A 等級應為 1–7。" };
  }

  // ---------- GPX parse ----------
  const gpxResult = parseAndValidateGpx(gpx_text);

  if (gpxResult.error) {
    return { error: gpxResult.error };
  }

  const { metrics, simplifiedTrack } = gpxResult;

  // ---------- insert ----------
  const { error: insertError } = await supabase.from("trip_reports").insert({
    canyon_id,
    trip_date,
    gpx_data: gpx_text,
    simplified_track: simplifiedTrack,
    distance_km: metrics.distanceKm,
    duration_min: metrics.durationMin,
    elevation_gain: metrics.elevationGain,
    elevation_loss: metrics.elevationLoss,
    max_elevation: metrics.maxElevation,
    min_elevation: metrics.minElevation,
    notes,
    water_level,
    v_rating,
    a_rating,
    t_rating,
    created_by: user.id,
  });

  if (insertError) {
    return { error: insertError.message };
  }

  // ---------- redirect to canyon page ----------
  const { data: canyon } = await supabase
    .from("canyons")
    .select("slug")
    .eq("id", canyon_id)
    .single();

  redirect(`/canyons/${canyon?.slug ?? canyon_id}`);
}
