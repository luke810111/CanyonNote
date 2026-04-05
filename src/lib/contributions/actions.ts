"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseAndValidateGpx } from "@/lib/gpx/ingest";
import { generateSlug } from "@/lib/utils/slug";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

import type { ContributionActionState } from "./types";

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
  const canyonMode = String(formData.get("canyon_mode") ?? "").trim();
  const gpx_text = String(formData.get("gpx_text") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const v_rating_raw = String(formData.get("v_rating") ?? "").trim();
  const a_rating_raw = String(formData.get("a_rating") ?? "").trim();
  const t_rating = String(formData.get("t_rating") ?? "").trim() || null;

  // ---------- validate required ----------
  if (!canyonMode || !gpx_text) {
    return { error: "請選擇溪谷並上傳 GPX 檔案。" };
  }

  // ---------- resolve canyon ----------
  let canyonId: string;
  let canyonSlug: string;
  let createdCanyonId: string | null = null;

  if (canyonMode === "create") {
    const newCanyonName = String(formData.get("new_canyon_name") ?? "").trim();
    const newCanyonRegion = String(formData.get("new_canyon_region") ?? "").trim();

    if (!newCanyonName || !newCanyonRegion) {
      return { error: "請填寫溪谷名稱與地區。" };
    }

    const slug = generateSlug(newCanyonName);

    const { data: newCanyon, error: canyonError } = await supabase
      .from("canyons")
      .insert({
        name: newCanyonName,
        region: newCanyonRegion,
        slug,
        created_by: user.id,
      })
      .select("id, slug")
      .single();

    if (canyonError) {
      if (canyonError.code === "23505") {
        return { error: `溪谷名稱「${newCanyonName}」已存在，請使用不同名稱或選擇現有溪谷。` };
      }
      return { error: `建立溪谷失敗：${canyonError.message || "未知錯誤"}` };
    }

    canyonId = newCanyon.id;
    canyonSlug = newCanyon.slug;
    createdCanyonId = newCanyon.id;
  } else if (canyonMode === "select") {
    canyonId = String(formData.get("canyon_id") ?? "").trim();
    if (!canyonId) {
      return { error: "請選擇溪谷路線。" };
    }

    const { data: existing } = await supabase
      .from("canyons")
      .select("slug")
      .eq("id", canyonId)
      .single();

    canyonSlug = existing?.slug ?? canyonId;
  } else {
    return { error: "請選擇投稿方式。" };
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
    // Rollback: delete newly created canyon if trip_report won't proceed
    if (createdCanyonId) {
      await supabase.from("canyons").delete().eq("id", createdCanyonId);
    }
    return { error: gpxResult.error };
  }

  const { metrics, simplifiedTrack } = gpxResult;
  const trip_date = gpxResult.trip_date;

  if (!trip_date) {
    if (createdCanyonId) {
      await supabase.from("canyons").delete().eq("id", createdCanyonId);
    }
    return { error: "GPX 無時間戳記，無法確認探訪日期。" };
  }

  // ---------- insert trip_report ----------
  const { error: insertError } = await supabase.from("trip_reports").insert({
    canyon_id: canyonId,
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
    water_level: null,
    v_rating,
    a_rating,
    t_rating,
    created_by: user.id,
  });

  if (insertError) {
    // Rollback: delete newly created canyon if trip_report insert failed
    if (createdCanyonId) {
      await supabase.from("canyons").delete().eq("id", createdCanyonId);
    }
    return { error: insertError.message };
  }

  // ---------- redirect to canyon page ----------
  revalidatePath("/");
  revalidatePath(`/canyons/${canyonSlug}`);
  revalidatePath("/contribute");
  redirect(`/canyons/${canyonSlug}`);
}
