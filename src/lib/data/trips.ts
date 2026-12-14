import { createSupabaseServer } from "@/lib/supabase/server";

export interface UserTripReport {
  id: string;
  activity_type: string | null;
  canyon_id: string;
  trip_date: string;
  distance_km: number | null;
  duration_min: number | null;
  total_drop_m: number | null;
  rating: number | null;
  raps_count: number | null;
  approach_time_min: number | null;
  tour_time_min: number | null;
  return_time_min: number | null;
  notes: string | null;
  created_at: string;
  canyon: {
    slug: string;
    name: string;
    review_status?: "pending" | "approved";
  } | null;
}

/**
 * Fetch all trip reports by a specific user, ordered by trip_date DESC.
 */
export async function getUserTripReports(userId: string): Promise<UserTripReport[]> {
  const supabase = await createSupabaseServer();

  const { data, error } = await supabase
    .from("trip_reports")
    .select(`
      id,
      canyon_id,
      trip_date,
      activity_type,
      distance_km,
      duration_min,
      total_drop_m,
      rating,
      raps_count,
      approach_time_min,
      tour_time_min,
      return_time_min,
      notes,
      created_at,
      canyons(slug, name, review_status)
    `)
    .eq("created_by", userId)
    .order("trip_date", { ascending: false });

  if (error) {
    console.error("Error fetching user trip reports:", error);
    return [];
  }

  // Transform the joined data - use type assertion for the joined result
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = data as any[];
  const trips: UserTripReport[] = rows.map((row) => ({
    id: row.id,
    canyon_id: row.canyon_id,
    trip_date: row.trip_date,
    activity_type: row.activity_type,
    distance_km: row.distance_km,
    duration_min: row.duration_min,
    total_drop_m: row.total_drop_m,
    rating: row.rating,
    raps_count: row.raps_count,
    approach_time_min: row.approach_time_min,
    tour_time_min: row.tour_time_min,
    return_time_min: row.return_time_min,
    notes: row.notes,
    created_at: row.created_at,
    canyon: row.canyons
      ? { slug: row.canyons.slug, name: row.canyons.name, review_status: row.canyons.review_status }
      : null,
  }));

  return trips;
}

/**
 * Fetch a single trip report by ID with canyon info.
 */
export async function getTripReportById(
  tripReportId: string,
): Promise<UserTripReport | null> {
  const supabase = await createSupabaseServer();

  const { data, error } = await supabase
    .from("trip_reports")
    .select(`
      id,
      canyon_id,
      trip_date,
      activity_type,
      distance_km,
      duration_min,
      total_drop_m,
      rating,
      raps_count,
      approach_time_min,
      tour_time_min,
      return_time_min,
      notes,
      water_level,
      v_rating,
      a_rating,
      t_rating,
      shuttle_info,
      longest_rappel_m,
      entry_lat,
      entry_lng,
      exit_lat,
      exit_lng,
      parking_lat,
      parking_lng,
      created_by,
      created_at,
      updated_at,
      canyons!inner(slug, name)
    `)
    .eq("id", tripReportId)
    .single();

  if (error || !data) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any;

  return {
    id: row.id,
    canyon_id: row.canyon_id,
    trip_date: row.trip_date,
    activity_type: row.activity_type,
    distance_km: row.distance_km,
    duration_min: row.duration_min,
    total_drop_m: row.total_drop_m,
    rating: row.rating,
    raps_count: row.raps_count,
    approach_time_min: row.approach_time_min,
    tour_time_min: row.tour_time_min,
    return_time_min: row.return_time_min,
    notes: row.notes,
    created_at: row.created_at,
    canyon: row.canyons
      ? {
          slug: (row.canyons as unknown as { slug: string }).slug,
          name: (row.canyons as unknown as { name: string }).name,
        }
      : null,
  };
}

/**
 * Extended type for edit page - includes all editable fields
 */
export interface TripReportEditData {
  id: string;
  activity_type: string | null;
  canyon_id: string;
  canyon_slug: string;
  canyon_name: string;
  trip_date: string;
  gpx_data: string | null;
  simplified_track: Array<{ lat: number; lng: number; ele?: number; time?: number }> | null;
  water_level: string | null;
  v_rating: number | null;
  a_rating: number | null;
  t_rating: string | null;
  rating: number | null;
  shuttle_info: string | null;
  raps_count: number | null;
  longest_rappel_m: number | null;
  distance_km: number | null;
  total_drop_m: number | null;
  approach_time_min: number | null;
  tour_time_min: number | null;
  return_time_min: number | null;
  entry_lat: number | null;
  entry_lng: number | null;
  exit_lat: number | null;
  exit_lng: number | null;
  parking_lat: number | null;
  parking_lng: number | null;
  notes: string | null;
  created_by: string;
}

/**
 * Fetch trip report data for editing - includes all editable fields + ownership info
 */
export async function getTripReportForEdit(
  tripReportId: string,
): Promise<TripReportEditData | null> {
  const supabase = await createSupabaseServer();

  const { data, error } = await supabase
    .from("trip_reports")
    .select(`
      id,
      canyon_id,
      trip_date,
      activity_type,
      gpx_data,
      simplified_track,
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
      notes,
      created_by,
      canyons(slug, name)
    `)
    .eq("id", tripReportId)
    .single();

  if (error || !data) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any;

  return {
    id: row.id,
    canyon_id: row.canyon_id,
    canyon_slug: row.canyons?.slug ?? "",
    canyon_name: row.canyons?.name ?? "",
    trip_date: row.trip_date,
    activity_type: row.activity_type,
    gpx_data: row.gpx_data ?? null,
    simplified_track: row.simplified_track ?? null,
    water_level: row.water_level,
    v_rating: row.v_rating,
    a_rating: row.a_rating,
    t_rating: row.t_rating,
    rating: row.rating,
    shuttle_info: row.shuttle_info,
    raps_count: row.raps_count,
    longest_rappel_m: row.longest_rappel_m,
    distance_km: row.distance_km,
    total_drop_m: row.total_drop_m,
    approach_time_min: row.approach_time_min,
    tour_time_min: row.tour_time_min,
    return_time_min: row.return_time_min,
    entry_lat: row.entry_lat,
    entry_lng: row.entry_lng,
    exit_lat: row.exit_lat,
    exit_lng: row.exit_lng,
    parking_lat: row.parking_lat,
    parking_lng: row.parking_lng,
    notes: row.notes,
    created_by: row.created_by,
  };
}
