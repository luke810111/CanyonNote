"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseAndValidateGpx } from "@/lib/gpx/ingest";
import { generateSlug } from "@/lib/utils/slug";
import { validateOfficialName } from "@/lib/routes/titles";
import { isActivityType } from "@/lib/trips/activity";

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

function parseNum(formData: FormData, key: string): number | null {
  const val = String(formData.get(key) ?? "").trim();
  if (!val) return null;
  const n = Number(val);
  return isNaN(n) ? null : n;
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
  const activity_type = String(formData.get("activity_type") ?? "").trim();
  if (!isActivityType(activity_type)) return { error: "請選擇有效的活動類型。" };
  const canyonMode = String(formData.get("canyon_mode") ?? "").trim();
  const gpx_text = String(formData.get("gpx_text") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const v_rating_raw = String(formData.get("v_rating") ?? "").trim();
  const a_rating_raw = String(formData.get("a_rating") ?? "").trim();
  const t_rating = String(formData.get("t_rating") ?? "").trim() || null;
  const entry_lat = parseNum(formData, "entry_lat");
  const entry_lng = parseNum(formData, "entry_lng");
  const exit_lat = parseNum(formData, "exit_lat");
  const exit_lng = parseNum(formData, "exit_lng");
  const parking_lat = parseNum(formData, "parking_lat");
  const parking_lng = parseNum(formData, "parking_lng");
  const total_drop_m = parseNum(formData, "total_drop_m");
  const distance_km_override = parseNum(formData, "distance_km");
  const approach_time_min = parseNum(formData, "approach_time_min");
  const tour_time_min = parseNum(formData, "tour_time_min");
  const return_time_min = parseNum(formData, "return_time_min");
  const raps_count = parseNum(formData, "raps_count");
  const longest_rappel_m = parseNum(formData, "longest_rappel_m");
  const rating = parseNum(formData, "rating");
  const shuttle_info = String(formData.get("shuttle_info") ?? "").trim() || null;

  // ---------- validate required ----------
  if (!canyonMode || !gpx_text) {
    return { error: "請選擇溪谷並上傳 GPX 檔案。" };
  }

  // ---------- GPX parse ----------
  const gpxResult = parseAndValidateGpx(gpx_text);

  if (gpxResult.error) {
    return { error: gpxResult.error };
  }

  const { metrics, simplifiedTrack } = gpxResult;
  const trip_date = gpxResult.trip_date;

  if (!trip_date) {
    return { error: "GPX 無時間戳記，無法確認探訪日期。" };
  }
  // Validate before creating a pending route, avoiding empty review tasks on failure.
  const v_rating = activity_type === "canyoning" && v_rating_raw ? Number(v_rating_raw) : null;
  const a_rating = activity_type === "canyoning" && a_rating_raw ? Number(a_rating_raw) : null;
  if (v_rating !== null && (!Number.isInteger(v_rating) || v_rating < 1 || v_rating > 7)) {
    return { error: "V 等級應為 1–7。" };
  }
  if (a_rating !== null && (!Number.isInteger(a_rating) || a_rating < 1 || a_rating > 7)) {
    return { error: "A 等級應為 1–7。" };
  }
  if (activity_type === "canyoning" && t_rating && !["I", "II", "III", "IV", "V", "VI"].includes(t_rating)) {
    return { error: "承諾度／時間應為 I–VI，或留白。" };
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
    const invalidName = validateOfficialName(newCanyonName);
    if (invalidName) return { error: invalidName };

    const slug = generateSlug(newCanyonName);

    const { data: newCanyon, error: canyonError } = await supabase
      .from("canyons")
      .insert({
        name: newCanyonName,
        region: newCanyonRegion,
        slug,
        created_by: user.id,
        review_status: "pending",
        entry_lat: gpxResult.entryLat,
        entry_lng: gpxResult.entryLng,
        exit_lat: gpxResult.exitLat,
        exit_lng: gpxResult.exitLng,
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
      .select("slug, review_status, created_by")
      .eq("id", canyonId)
      .single();

    if (!existing || (existing.review_status !== "approved" && existing.created_by !== user.id)) {
      return { error: "請選擇已確認的溪谷，或自己的待確認溪谷。" };
    }
    canyonSlug = existing.slug;
  } else {
    return { error: "請選擇投稿方式。" };
  }

  // ---------- insert trip_report ----------
  const { error: insertError } = await supabase.from("trip_reports").insert({
    activity_type,
    canyon_id: canyonId,
    trip_date,
    gpx_data: gpx_text,
    simplified_track: simplifiedTrack,
    distance_km: distance_km_override ?? metrics.distanceKm,
    duration_min: metrics.durationMin,
    elevation_gain: metrics.elevationGain,
    elevation_loss: metrics.elevationLoss,
    max_elevation: metrics.maxElevation,
    min_elevation: metrics.minElevation,
    total_drop_m,
    notes,
    water_level: null,
    v_rating,
    a_rating,
    t_rating: activity_type === "canyoning" ? t_rating : null,
    rating,
    raps_count,
    longest_rappel_m,
    approach_time_min,
    tour_time_min,
    return_time_min,
    entry_lat,
    entry_lng,
    exit_lat,
    exit_lng,
    parking_lat,
    parking_lng,
    shuttle_info,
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
  revalidatePath("/admin/routes");
  revalidatePath("/profile");
  // Private reports remain accessible without exposing a public canyon page.
  redirect("/profile");
}

// ---------------------------------------------------------------------------
// Delete Trip Report Action
// ---------------------------------------------------------------------------

export async function deleteTripReportAction(
  tripReportId: string,
): Promise<{ error: string | null }> {
  const supabase = await createSupabaseActionClient();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "請先登入。" };
  }

  // Fetch trip report to get canyon slug and verify ownership
  const { data: tripReport, error: fetchError } = await supabase
    .from("trip_reports")
    .select("id, canyon_id, created_by")
    .eq("id", tripReportId)
    .single();

  if (fetchError || !tripReport) {
    return { error: "找不到此投稿。" };
  }

  // Ownership check
  if (tripReport.created_by !== user.id) {
    return { error: "無權限刪除此投稿。" };
  }

  // Get canyon slug for revalidation
  const { data: canyon } = await supabase
    .from("canyons")
    .select("slug")
    .eq("id", tripReport.canyon_id)
    .single();

  // Delete the trip report (cascades to annotations and media)
  const { error: deleteError } = await supabase
    .from("trip_reports")
    .delete()
    .eq("id", tripReportId);

  if (deleteError) {
    return { error: `刪除失敗：${deleteError.message}` };
  }

  // Revalidate paths
  revalidatePath("/");
  revalidatePath("/profile");
  if (canyon?.slug) {
    revalidatePath(`/canyons/${canyon.slug}`);
  }

  return { error: null };
}

// ---------------------------------------------------------------------------
// Update Trip Report Action
// ---------------------------------------------------------------------------

export async function updateTripReportAction(
  _prev: ContributionActionState,
  formData: FormData,
): Promise<ContributionActionState> {
  const supabase = await createSupabaseActionClient();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "請先登入。" };
  }

  // Get trip report ID
  const tripReportId = String(formData.get("trip_report_id") ?? "").trim();
  if (!tripReportId) {
    return { error: "缺少投稿 ID。" };
  }

  // Fetch trip report to verify ownership
  const { data: tripReport, error: fetchError } = await supabase
    .from("trip_reports")
    .select("id, canyon_id, created_by, trip_date, activity_type")
    .eq("id", tripReportId)
    .single();

  if (fetchError || !tripReport) {
    return { error: "找不到此投稿。" };
  }

  // Ownership check
  if (tripReport.created_by !== user.id) {
    return { error: "無權限編輯此投稿。" };
  }

  // Extract editable fields only
  const activity_type = String(formData.get("activity_type") ?? "").trim();
  if (!isActivityType(activity_type)) return { error: "請選擇有效的活動類型。" };
  const trip_date = String(formData.get("trip_date") ?? "").trim() || tripReport.trip_date;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const water_level = String(formData.get("water_level") ?? "").trim() || null;
  const v_rating_raw = String(formData.get("v_rating") ?? "").trim();
  const a_rating_raw = String(formData.get("a_rating") ?? "").trim();
  const t_rating = String(formData.get("t_rating") ?? "").trim() || null;
  const rating = parseNum(formData, "rating");
  const shuttle_info = String(formData.get("shuttle_info") ?? "").trim() || null;
  const raps_count = parseNum(formData, "raps_count");
  const longest_rappel_m = parseNum(formData, "longest_rappel_m");
  const distance_km = parseNum(formData, "distance_km");
  const total_drop_m = parseNum(formData, "total_drop_m");
  const approach_time_min = parseNum(formData, "approach_time_min");
  const tour_time_min = parseNum(formData, "tour_time_min");
  const return_time_min = parseNum(formData, "return_time_min");
  const entry_lat = parseNum(formData, "entry_lat");
  const entry_lng = parseNum(formData, "entry_lng");
  const exit_lat = parseNum(formData, "exit_lat");
  const exit_lng = parseNum(formData, "exit_lng");
  const parking_lat = parseNum(formData, "parking_lat");
  const parking_lng = parseNum(formData, "parking_lng");

  // Validate ratings
  const v_rating = v_rating_raw ? Number(v_rating_raw) : null;
  const a_rating = a_rating_raw ? Number(a_rating_raw) : null;

  if (
    v_rating !== null &&
    (!Number.isInteger(v_rating) || v_rating < 1 || v_rating > 7)
  ) {
    return { error: "V 等級應為 1–7。" };
  }
  if (
    a_rating !== null &&
    (!Number.isInteger(a_rating) || a_rating < 1 || a_rating > 7)
  ) {
    return { error: "A 等級應為 1–7。" };
  }
  if (activity_type === "canyoning" && t_rating && !["I", "II", "III", "IV", "V", "VI"].includes(t_rating)) {
    return { error: "承諾度／時間應為 I–VI，或留白。" };
  }

  // Resolve canyon_id (allow changing canyon in edit mode)
  let resolvedCanyonId = tripReport.canyon_id;
  let createdCanyonId: string | null = null;
  const canyonMode = String(formData.get("canyon_mode") ?? "").trim();
  const { data: originalCanyon } = await supabase.from("canyons")
    .select("review_status").eq("id", tripReport.canyon_id).single();
  if (!originalCanyon) return { error: "找不到所屬溪谷。" };
  if (originalCanyon.review_status === "pending" &&
    (canyonMode === "create" || (canyonMode === "select" && String(formData.get("canyon_id") ?? "") !== tripReport.canyon_id))) {
    return { error: "待確認路線需由管理員調整歸屬；你仍可編輯探訪資料。" };
  }
  if (canyonMode === "select") {
    const newCanyonId = String(formData.get("canyon_id") ?? "").trim();
    if (newCanyonId) resolvedCanyonId = newCanyonId;
  } else if (canyonMode === "create") {
    const newCanyonName = String(formData.get("new_canyon_name") ?? "").trim();
    const newCanyonRegion = String(formData.get("new_canyon_region") ?? "").trim();
    if (newCanyonName && newCanyonRegion) {
      const invalidName = validateOfficialName(newCanyonName);
      if (invalidName) return { error: invalidName };
      const slug = generateSlug(newCanyonName);
      const { data: newCanyon, error: canyonError } = await supabase
        .from("canyons")
        .insert({ name: newCanyonName, region: newCanyonRegion, slug, created_by: user.id, review_status: "pending" })
        .select("id")
        .single();
      if (canyonError) {
        if (canyonError.code === "23505") {
          return { error: `溪谷名稱「${newCanyonName}」已存在，請使用不同名稱或選擇現有溪谷。` };
        }
        return { error: `建立溪谷失敗：${canyonError.message || "未知錯誤"}` };
      }
      resolvedCanyonId = newCanyon.id;
      createdCanyonId = newCanyon.id;
    } else {
      return { error: "請填寫建議溪谷名稱與地區。" };
    }
  }

  // Build update payload - only editable fields
  const updatePayload: Record<string, unknown> = {
    activity_type,
    canyon_id: resolvedCanyonId,
    trip_date,
    notes,
    water_level,
    v_rating,
    a_rating,
    t_rating,
    rating,
    shuttle_info,
    raps_count,
    longest_rappel_m,
    distance_km,
    total_drop_m,
    approach_time_min,
    tour_time_min,
    return_time_min,
    entry_lat,
    entry_lng,
    exit_lat,
    exit_lng,
    parking_lat,
    parking_lng,
  };
  if (activity_type !== "canyoning") {
    // Preserve legacy hidden grades only for unchanged non-descent records.
    delete updatePayload.v_rating;
    delete updatePayload.a_rating;
    delete updatePayload.t_rating;
    if (tripReport.activity_type !== activity_type || formData.get("activity_changed") === "1") {
      updatePayload.v_rating = null;
      updatePayload.a_rating = null;
      updatePayload.t_rating = null;
    }
  }

  // Update the trip report
  const { error: updateError } = await supabase
    .from("trip_reports")
    .update(updatePayload)
    .eq("id", tripReportId);

  if (updateError) {
    if (createdCanyonId) await supabase.from("canyons").delete().eq("id", createdCanyonId);
    return { error: `更新失敗：${updateError.message}` };
  }

  // Get canyon slug for revalidation
  const { data: canyon } = await supabase
    .from("canyons")
    .select("slug")
    .eq("id", tripReport.canyon_id)
    .single();

  // Revalidate paths
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/contribute");
  if (canyon?.slug) {
    revalidatePath(`/canyons/${canyon.slug}`);
  }

  revalidatePath("/admin/routes");
  redirect("/profile");
}

// ---------------------------------------------------------------------------
// Waypoint Actions
// ---------------------------------------------------------------------------

export async function createWaypointAction(payload: {
  canyon_id: string;
  canyon_slug: string;
  lat: number;
  lng: number;
  type: string;
  name: string | null;
  description: string | null;
  elevation: number | null;
}): Promise<{ error: string | null }> {
  const supabase = await createSupabaseActionClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "請先登入。" };

  const { error } = await supabase.from("canyon_waypoints").insert({
    canyon_id: payload.canyon_id,
    lat: payload.lat,
    lng: payload.lng,
    type: payload.type,
    name: payload.name || null,
    description: payload.description || null,
    elevation: payload.elevation,
    created_by: user.id,
  });

  if (error) return { error: `新增失敗：${error.message}` };

  revalidatePath(`/canyons/${payload.canyon_slug}`);
  return { error: null };
}

export async function updateWaypointAction(payload: {
  waypoint_id: string;
  canyon_slug: string;
  lat: number;
  lng: number;
  type: string;
  name: string | null;
  description: string | null;
  elevation: number | null;
}): Promise<{ error: string | null }> {
  const supabase = await createSupabaseActionClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "請先登入。" };

  // Fetch waypoint to verify ownership
  const { data: existing, error: fetchError } = await supabase
    .from("canyon_waypoints")
    .select("id, created_by")
    .eq("id", payload.waypoint_id)
    .single();

  if (fetchError || !existing) return { error: "找不到此航點。" };
  if (existing.created_by !== user.id) return { error: "無權限編輯此航點。" };

  const { error } = await supabase
    .from("canyon_waypoints")
    .update({
      lat: payload.lat,
      lng: payload.lng,
      type: payload.type,
      name: payload.name || null,
      description: payload.description || null,
      elevation: payload.elevation,
    })
    .eq("id", payload.waypoint_id);

  if (error) return { error: `更新失敗：${error.message}` };

  revalidatePath(`/canyons/${payload.canyon_slug}`);
  return { error: null };
}

export async function deleteWaypointAction(payload: {
  waypoint_id: string;
  canyon_slug: string;
}): Promise<{ error: string | null }> {
  const supabase = await createSupabaseActionClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "請先登入。" };

  // Fetch waypoint to verify ownership
  const { data: existing, error: fetchError } = await supabase
    .from("canyon_waypoints")
    .select("id, created_by")
    .eq("id", payload.waypoint_id)
    .single();

  if (fetchError || !existing) return { error: "找不到此航點。" };
  if (existing.created_by !== user.id) return { error: "無權限刪除此航點。" };

  const { error } = await supabase
    .from("canyon_waypoints")
    .delete()
    .eq("id", payload.waypoint_id);

  if (error) return { error: `刪除失敗：${error.message}` };

  revalidatePath(`/canyons/${payload.canyon_slug}`);
  return { error: null };
}
