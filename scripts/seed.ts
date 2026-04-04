import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import path from "path";

// ---------------------------------------------------------------------------
// Load .env.local
// ---------------------------------------------------------------------------
const envPath = path.join(process.cwd(), ".env.local");
const envContent = readFileSync(envPath, "utf8");
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIndex = trimmed.indexOf("=");
  if (eqIndex > 0) {
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface TrackPoint {
  lat: number;
  lng: number;
  ele: number;
  time: number;
}

interface Waypoint {
  lat: number;
  lng: number;
  name: string;
  elevation: number | null;
}

interface Metrics {
  distanceKm: number;
  durationMin: number;
  elevationGain: number;
  elevationLoss: number;
  maxElevation: number;
  minElevation: number;
}

// ---------------------------------------------------------------------------
// GPX Parsers
// ---------------------------------------------------------------------------
function parseTrackPoints(gpxXml: string): TrackPoint[] {
  const regex = /<trkpt\s+lat="([\d.-]+)"\s+lon="([\d.-]+)"[^>]*>([\s\S]*?)<\/trkpt>/g;
  const points: TrackPoint[] = [];
  for (const match of gpxXml.matchAll(regex)) {
    const inner = match[3];
    const eleMatch = inner.match(/<ele>([\d.-]+)<\/ele>/);
    const timeMatch = inner.match(/<time>(.*?)<\/time>/);
    points.push({
      lat: parseFloat(match[1]),
      lng: parseFloat(match[2]),
      ele: eleMatch ? parseFloat(eleMatch[1]) : 0,
      time: timeMatch ? new Date(timeMatch[1]).getTime() : 0,
    });
  }
  return points;
}

function parseWaypoints(gpxXml: string): Waypoint[] {
  const wpts: Waypoint[] = [];
  const wptRegex = /<wpt\s+lat="([\d.-]+)"\s+lon="([\d.-]+)"[^>]*>([\s\S]*?)<\/wpt>/g;
  for (const m of gpxXml.matchAll(wptRegex)) {
    const inner = m[3];
    const nameMatch = inner.match(/<name>([\s\S]*?)<\/name>/);
    const eleMatch = inner.match(/<ele>([\d.-]+)<\/ele>/);
    wpts.push({
      lat: parseFloat(m[1]),
      lng: parseFloat(m[2]),
      name: nameMatch?.[1]?.trim() ?? "",
      elevation: eleMatch ? parseFloat(eleMatch[1]) : null,
    });
  }
  return wpts;
}

function downsampleTrack(points: TrackPoint[], targetCount = 40): TrackPoint[] {
  if (points.length <= targetCount) return points;
  const step = Math.floor(points.length / targetCount);
  const result: TrackPoint[] = [];
  for (let i = 0; i < points.length && result.length < targetCount - 1; i += step) {
    result.push(points[i]);
  }
  // Always include last point
  result.push(points[points.length - 1]);
  return result;
}

function calculateMetrics(points: TrackPoint[]): Metrics {
  if (points.length === 0) {
    return { distanceKm: 0, durationMin: 0, elevationGain: 0, elevationLoss: 0, maxElevation: 0, minElevation: 0 };
  }

  let distanceM = 0;
  let elevationGain = 0;
  let elevationLoss = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    distanceM += haversineM(prev.lat, prev.lng, curr.lat, curr.lng);
    const diff = curr.ele - prev.ele;
    if (diff > 0) elevationGain += diff;
    else elevationLoss += Math.abs(diff);
  }

  const timePts = points.filter((p) => p.time > 0);
  const durationMin =
    timePts.length >= 2
      ? Math.round((timePts[timePts.length - 1].time - timePts[0].time) / 60000)
      : 0;

  const elevations = points.map((p) => p.ele);

  return {
    distanceKm: Math.round((distanceM / 1000) * 100) / 100,
    durationMin,
    elevationGain: Math.round(elevationGain),
    elevationLoss: Math.round(elevationLoss),
    maxElevation: Math.round(Math.max(...elevations)),
    minElevation: Math.round(Math.min(...elevations)),
  };
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getWaypointType(name: string): string {
  if (name.includes("瀑")) return "waterfall";
  return "rappel";
}

function readGpx(filename: string): string {
  const gpxPath = path.join(process.cwd(), "public", "gpx", filename);
  return readFileSync(gpxPath, "utf8");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log("🌊 Starting canyon seed...\n");

  // ── 1. Canyons ────────────────────────────────────────────────────────────
  const canyonsData = [
    {
      slug: "taigang-tributary",
      name: "泰崗溪支流溪降",
      region: "新竹",
      river_system: "泰崗溪",
      parking_lat: 24.57777,
      parking_lng: 121.33741,
      entry_lat: 24.57147,
      entry_lng: 121.36168,
      exit_lat: 24.56356,
      exit_lng: 121.34483,
      description: "經典峽谷路線，溪水偏冷，適合整日行程規劃。解鎖泳渡堰塞湖。",
    },
    {
      slug: "babian-right",
      name: "八邊溪右股溪降",
      region: "台東",
      river_system: "八邊溪",
      parking_lat: 23.09150,
      parking_lng: 121.34070,
      entry_lat: 23.10557,
      entry_lng: 121.32942,
      exit_lat: 23.09131,
      exit_lng: 121.34045,
      description: "溪谷地形豐富多變，兩天行程。",
    },
    {
      slug: "pingsai-waterfall",
      name: "坪瀨瀑布溪降",
      region: "南投",
      river_system: "陳有蘭溪",
      parking_lat: 23.66142,
      parking_lng: 120.82822,
      entry_lat: 23.65486,
      entry_lng: 120.82891,
      exit_lat: 23.65947,
      exit_lng: 120.82972,
      description: "坪瀨百米瀑布，山區峽谷地形，沿線瀑布密集。",
    },
  ];

  const { data: insertedCanyons, error: canyonError } = await supabase
    .from("canyons")
    .upsert(canyonsData, { onConflict: "slug" })
    .select("id, slug, name");

  if (canyonError) throw new Error(`Canyon insert failed: ${canyonError.message}`);
  console.log(`✅ Canyons inserted: ${insertedCanyons!.length}`);
  for (const c of insertedCanyons!) {
    console.log(`   • ${c.name} (${c.slug}) → ${c.id}`);
  }

  const canyonIdBySlug: Record<string, string> = {};
  for (const c of insertedCanyons!) {
    canyonIdBySlug[c.slug] = c.id;
  }

  const canyonIds = insertedCanyons!.map((c) => c.id);

  const { error: deleteTripError } = await supabase
    .from("trip_reports")
    .delete()
    .in("canyon_id", canyonIds);

  if (deleteTripError) throw new Error(`Trip report cleanup failed: ${deleteTripError.message}`);

  const { error: deleteWaypointError } = await supabase
    .from("canyon_waypoints")
    .delete()
    .eq("canyon_id", canyonIdBySlug["babian-right"]);

  if (deleteWaypointError) throw new Error(`Waypoint cleanup failed: ${deleteWaypointError.message}`);

  // ── 2. Trip Reports ───────────────────────────────────────────────────────
  type WaterLevel = "dry" | "low" | "normal" | "high" | "crazy";
  type TRating = "I" | "II" | "III" | "IV" | "V" | "VI";

  const tripDefs: Array<{
    gpxFile: string;
    canyon_slug: string;
    trip_date: string;
    water_level: WaterLevel;
    v_rating: number;
    a_rating: number;
    t_rating: TRating;
    approach_time_min: number;
    tour_time_min: number;
    return_time_min: number;
    rating: number;
    raps_count: number;
    longest_rappel_m: number;
    like_count: number;
    parking_lat: number;
    parking_lng: number;
    entry_lat: number;
    entry_lng: number;
    exit_lat: number;
    exit_lng: number;
  }> = [
    {
      gpxFile: "2025-10-18_泰崗溪.gpx",
      canyon_slug: "taigang-tributary",
      trip_date: "2025-10-18",
      water_level: "normal",
      v_rating: 2,
      a_rating: 3,
      t_rating: "II",
      approach_time_min: 30,
      tour_time_min: 180,
      return_time_min: 25,
      rating: 4,
      raps_count: 3,
      longest_rappel_m: 25,
      like_count: 2,
      parking_lat: 24.57777,
      parking_lng: 121.33741,
      entry_lat: 24.57147,
      entry_lng: 121.36168,
      exit_lat: 24.56356,
      exit_lng: 121.34483,
    },
    {
      gpxFile: "八邊右股20250823.gpx",
      canyon_slug: "babian-right",
      trip_date: "2025-08-23",
      water_level: "normal",
      v_rating: 3,
      a_rating: 1,
      t_rating: "III",
      approach_time_min: 60,
      tour_time_min: 480,
      return_time_min: 45,
      rating: 5,
      raps_count: 9,
      longest_rappel_m: 50,
      like_count: 8,
      parking_lat: 23.09150,
      parking_lng: 121.34070,
      entry_lat: 23.10557,
      entry_lng: 121.32942,
      exit_lat: 23.09131,
      exit_lng: 121.34045,
    },
    {
      gpxFile: "2025-11-08_09-11-29八邊溪.gpx",
      canyon_slug: "babian-right",
      trip_date: "2025-11-08",
      water_level: "normal",
      v_rating: 3,
      a_rating: 1,
      t_rating: "III",
      approach_time_min: 55,
      tour_time_min: 420,
      return_time_min: 40,
      rating: 4,
      raps_count: 7,
      longest_rappel_m: 42,
      like_count: 3,
      parking_lat: 23.09131,
      parking_lng: 121.34045,
      entry_lat: 23.10557,
      entry_lng: 121.32942,
      exit_lat: 23.09131,
      exit_lng: 121.34045,
    },
    {
      gpxFile: "2026-01-31_08-54-41坪賴.gpx",
      canyon_slug: "pingsai-waterfall",
      trip_date: "2026-01-31",
      water_level: "normal",
      v_rating: 3,
      a_rating: 1,
      t_rating: "I",
      approach_time_min: 20,
      tour_time_min: 120,
      return_time_min: 20,
      rating: 4,
      raps_count: 5,
      longest_rappel_m: 80,
      like_count: 5,
      parking_lat: 23.66142,
      parking_lng: 120.82822,
      entry_lat: 23.65486,
      entry_lng: 120.82891,
      exit_lat: 23.65947,
      exit_lng: 120.82972,
    },
  ];

  const tripInserts = tripDefs.map(({ gpxFile, canyon_slug, ...rest }) => {
    console.log(`   • Parsing GPX: ${gpxFile}`);
    const gpxXml = readGpx(gpxFile);
    const points = parseTrackPoints(gpxXml);
    console.log(`     → ${points.length} track points`);
    const metrics = calculateMetrics(points);
    const simplified = downsampleTrack(points, 40);
    console.log(`     → simplified to ${simplified.length} points`);
    return {
      canyon_id: canyonIdBySlug[canyon_slug],
      gpx_data: gpxXml,
      simplified_track: simplified.map((p) => ({ lat: p.lat, lng: p.lng, ele: p.ele, time: p.time })),
      distance_km: metrics.distanceKm,
      duration_min: metrics.durationMin,
      elevation_gain: metrics.elevationGain,
      elevation_loss: metrics.elevationLoss,
      max_elevation: metrics.maxElevation,
      min_elevation: metrics.minElevation,
      ...rest,
    };
  });

  const { data: insertedTrips, error: tripError } = await supabase
    .from("trip_reports")
    .insert(tripInserts)
    .select("id, trip_date, canyon_id");

  if (tripError) throw new Error(`Trip report insert failed: ${tripError.message}`);
  console.log(`\n✅ Trip reports inserted: ${insertedTrips!.length}`);
  for (const t of insertedTrips!) {
    console.log(`   • ${t.trip_date} → ${t.id}`);
  }

  // ── 3. Waypoints ──────────────────────────────────────────────────────────
  console.log("\n   Parsing waypoints from 八邊右股20250823.gpx...");
  const babianGpx = readGpx("八邊右股20250823.gpx");
  const waypoints = parseWaypoints(babianGpx);
  console.log(`   → ${waypoints.length} waypoints found`);

  const waypointInserts = waypoints.map((w) => ({
    canyon_id: canyonIdBySlug["babian-right"],
    lat: w.lat,
    lng: w.lng,
    name: w.name,
    elevation: w.elevation,
    type: getWaypointType(w.name),
  }));

  const { data: insertedWpts, error: wptError } = await supabase
    .from("canyon_waypoints")
    .insert(waypointInserts)
    .select("id, name, type");

  if (wptError) throw new Error(`Waypoint insert failed: ${wptError.message}`);
  console.log(`✅ Waypoints inserted: ${insertedWpts!.length}`);
  for (const w of insertedWpts!) {
    console.log(`   • [${w.type}] ${w.name}`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log("\n🎉 Seed complete!");
  console.log(`   Canyons      : ${insertedCanyons!.length}`);
  console.log(`   Trip Reports : ${insertedTrips!.length}`);
  console.log(`   Waypoints    : ${insertedWpts!.length}`);
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err.message ?? err);
  process.exit(1);
});
