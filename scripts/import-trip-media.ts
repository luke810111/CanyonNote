/**
 * Imports a trip's GPX track plus its matching photos/videos into CanyonNote.
 *
 * - Creates (or reuses) a canyon and trip_report from the GPX file.
 * - Scans a media folder for Google Pixel photos/videos, whose filenames
 *   encode the UTC capture time (see src/lib/media/pixel-filename.ts).
 * - Time-interpolates each file's position along the GPX track.
 * - Compresses photos and uploads them to the `trip-media` Storage bucket.
 * - Videos are NOT uploaded (they stay on Google Drive) — only a placeholder
 *   row is created; fill in `external_url` manually afterwards.
 * - Everything is inserted as `published = false`. Review in Supabase Studio
 *   and flip `published` to `true` per item before it goes live.
 *
 * Usage:
 *   npx tsx scripts/import-trip-media.ts \
 *     --gpx "<path-to.gpx>" \
 *     --media-dir "<folder-with-photos-and-videos>" \
 *     --canyon-name "肯都爾溪" \
 *     --region "台東" \
 *     [--river-system "..."] [--description "..."] [--canyon-slug "..."] \
 *     [--owner-email "luke810111@gmail.com"] [--resize-width 1920] [--dry-run]
 *
 * To re-compress/re-upload photos that were already imported (e.g. after
 * raising --resize-width), add --reupload-existing. This overwrites the
 * Storage object in place — it does NOT touch the media row (published
 * state, caption, etc. are preserved) and never touches videos.
 *
 * To remove media rows whose source file no longer exists in --media-dir
 * (e.g. you deleted photos/videos from the Drive folder), add
 * --prune-missing. Only rows whose caption matches this tool's own
 * filename convention are ever considered for pruning — rows with a
 * hand-edited caption are left alone. For photos, the Storage object is
 * deleted too.
 *
 * For maintenance runs (reupload/prune) against a trip whose local GPX file
 * is gone, pass --trip-report-id <id> instead of --gpx/--canyon-name/
 * --region. The GPX is read back from the trip_reports row in the database.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "fs";
import path from "path";
import sharp from "sharp";

import { parseTrackPoints } from "@/lib/gpx";
import { parseAndValidateGpx } from "@/lib/gpx/ingest";
import { parsePixelFilename } from "@/lib/media/pixel-filename";
import { interpolatePositionAtTime } from "@/lib/media/track-position";
import { generateSlug } from "@/lib/utils/slug";
import type { Database, Json } from "@/types/database.types";

// ---------------------------------------------------------------------------
// Load .env.local (same pattern as scripts/seed.ts)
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

const supabase = createClient<Database>(supabaseUrl, serviceRoleKey);

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------
function getArg(name: string): string | undefined {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx === -1) return undefined;
  return process.argv[idx + 1];
}

const dryRun = process.argv.includes("--dry-run");
const ownerEmail = getArg("owner-email") ?? "luke810111@gmail.com";
const gpxPath = getArg("gpx");
const mediaDir = getArg("media-dir");
const canyonName = getArg("canyon-name");
const region = getArg("region");
const riverSystem = getArg("river-system") ?? null;
const description = getArg("description") ?? null;
const canyonSlugArg = getArg("canyon-slug");
const resizeWidth = Number(getArg("resize-width")) || 1920;
const reuploadExisting = process.argv.includes("--reupload-existing");
const pruneMissing = process.argv.includes("--prune-missing");
const existingTripReportId = getArg("trip-report-id");

if (!mediaDir || (!existingTripReportId && (!gpxPath || !canyonName || !region))) {
  console.error(
    "Usage: npx tsx scripts/import-trip-media.ts --gpx <path> --media-dir <dir> --canyon-name <name> --region <region> " +
      "[--river-system <name>] [--description <text>] [--canyon-slug <slug>] [--owner-email <email>] [--dry-run]\n" +
      "   or: npx tsx scripts/import-trip-media.ts --trip-report-id <id> --media-dir <dir> [--prune-missing] [--reupload-existing]",
  );
  process.exit(1);
}

const MEDIA_FILE_REGEX = /\.(jpe?g|mp4|mov)$/i;
const STORAGE_BUCKET = "trip-media";

async function main() {
  // ---------- 1. resolve owner ----------
  const { data: usersPage, error: usersError } = await supabase.auth.admin.listUsers();
  if (usersError) throw usersError;
  const owner = usersPage.users.find((u) => u.email === ownerEmail);
  if (!owner) throw new Error(`No user found with email ${ownerEmail}`);
  console.log(`Owner: ${owner.email} (${owner.id})`);

  let tripReportId: string;
  let trackPoints: ReturnType<typeof parseTrackPoints>;

  if (existingTripReportId) {
    // ---------- maintenance mode: operate on an existing trip, GPX read back from the DB ----------
    const { data: trip, error: tripFetchError } = await supabase
      .from("trip_reports")
      .select("id, gpx_data")
      .eq("id", existingTripReportId)
      .single();
    if (tripFetchError || !trip) throw new Error(`trip_report ${existingTripReportId} not found`);
    if (!trip.gpx_data) throw new Error(`trip_report ${existingTripReportId} has no gpx_data`);

    tripReportId = trip.id;
    trackPoints = parseTrackPoints(trip.gpx_data);
    console.log(`Using existing trip_report ${tripReportId} (GPX read from database, ${trackPoints.length} track points)`);
  } else {
    // ---------- 2. parse GPX ----------
    const gpxText = readFileSync(gpxPath!, "utf8");
    const ingest = parseAndValidateGpx(gpxText);
    if (ingest.error) throw new Error(`GPX error: ${ingest.error}`);
    trackPoints = parseTrackPoints(gpxText);
    console.log(`GPX: ${trackPoints.length} track points, trip_date=${ingest.trip_date}`);

    // ---------- 3. find-or-create canyon ----------
    const slug = canyonSlugArg ?? generateSlug(canyonName!);
    let canyonId: string;

    const { data: existingCanyon } = await supabase
      .from("canyons")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existingCanyon) {
      canyonId = existingCanyon.id;
      console.log(`Using existing canyon "${slug}" (${canyonId})`);
    } else if (dryRun) {
      canyonId = "dry-run-canyon-id";
      console.log(`[dry-run] would create canyon "${canyonName}" (${slug})`);
    } else {
      const { data: newCanyon, error: canyonError } = await supabase
        .from("canyons")
        .insert({
          name: canyonName!,
          region: region!,
          river_system: riverSystem,
          description,
          slug,
          created_by: owner.id,
          entry_lat: ingest.entryLat,
          entry_lng: ingest.entryLng,
          exit_lat: ingest.exitLat,
          exit_lng: ingest.exitLng,
        })
        .select("id")
        .single();
      if (canyonError) throw canyonError;
      canyonId = newCanyon.id;
      console.log(`Created canyon "${canyonName}" (${slug}) → ${canyonId}`);
    }

    // ---------- 4. find-or-create trip_report ----------
    const tripDate = ingest.trip_date;
    if (!tripDate) throw new Error("GPX has no timestamps; cannot determine trip_date");

    const { data: existingTrip } = await supabase
      .from("trip_reports")
      .select("id")
      .eq("canyon_id", canyonId)
      .eq("trip_date", tripDate)
      .maybeSingle();

    if (existingTrip) {
      tripReportId = existingTrip.id;
      console.log(`Using existing trip_report ${tripReportId} for ${tripDate}`);
    } else if (dryRun) {
      tripReportId = "dry-run-trip-report-id";
      console.log(`[dry-run] would create trip_report for ${tripDate}`);
    } else {
      const { data: newTrip, error: tripError } = await supabase
        .from("trip_reports")
        .insert({
          canyon_id: canyonId,
          trip_date: tripDate,
          gpx_data: gpxText,
          simplified_track: ingest.simplifiedTrack as unknown as Json,
          distance_km: ingest.metrics.distanceKm,
          duration_min: ingest.metrics.durationMin,
          elevation_gain: ingest.metrics.elevationGain,
          elevation_loss: ingest.metrics.elevationLoss,
          max_elevation: ingest.metrics.maxElevation,
          min_elevation: ingest.metrics.minElevation,
          total_drop_m: ingest.totalDropM,
          entry_lat: ingest.entryLat,
          entry_lng: ingest.entryLng,
          exit_lat: ingest.exitLat,
          exit_lng: ingest.exitLng,
          created_by: owner.id,
        })
        .select("id")
        .single();
      if (tripError) throw tripError;
      tripReportId = newTrip.id;
      console.log(`Created trip_report ${tripReportId} for ${tripDate}`);
    }
  }

  // ---------- 5. scan media dir ----------
  const files = readdirSync(mediaDir!).filter((f) => MEDIA_FILE_REGEX.test(f));
  console.log(`Found ${files.length} candidate media files in ${mediaDir}`);

  // ---------- 6. idempotency: skip filenames already imported ----------
  const alreadyImported = new Set<string>();
  if (!dryRun) {
    const { data: existingMedia } = await supabase
      .from("media")
      .select("id, caption, media_type, file_path")
      .eq("trip_report_id", tripReportId);
    for (const row of existingMedia ?? []) {
      if (row.caption) alreadyImported.add(row.caption);
    }

    // ---------- 6.5. prune rows whose source file was deleted ----------
    if (pruneMissing) {
      const currentFiles = new Set(files);
      const toPrune = (existingMedia ?? []).filter(
        (row) => row.caption && parsePixelFilename(row.caption) && !currentFiles.has(row.caption),
      );

      if (toPrune.length === 0) {
        console.log("Nothing to prune — every imported row still has a matching file.");
      } else {
        console.log(`Pruning ${toPrune.length} row(s) whose source file is gone from ${mediaDir}:`);
        for (const row of toPrune) {
          if (row.media_type === "photo" && row.file_path) {
            const { error: removeError } = await supabase.storage.from(STORAGE_BUCKET).remove([row.file_path]);
            if (removeError) {
              console.error(`  ✗ storage delete failed for ${row.caption}:`, removeError.message);
              continue;
            }
          }
          const { error: deleteError } = await supabase.from("media").delete().eq("id", row.id);
          if (deleteError) {
            console.error(`  ✗ row delete failed for ${row.caption}:`, deleteError.message);
            continue;
          }
          console.log(`  ✗ pruned: ${row.caption}`);
        }
      }
    }
  }

  let imported = 0;
  let reuploaded = 0;
  let skippedDuplicate = 0;
  let skippedUnparsed = 0;
  let skippedOutOfRange = 0;
  let failed = 0;

  for (const filename of files) {
    const parsed = parsePixelFilename(filename);
    if (!parsed) {
      console.warn(`  ⚠ unrecognized filename pattern, skipping: ${filename}`);
      skippedUnparsed++;
      continue;
    }

    if (alreadyImported.has(filename)) {
      if (reuploadExisting && parsed.mediaType === "photo" && !dryRun) {
        try {
          const srcPath = path.join(mediaDir!, filename);
          const compressed = await sharp(srcPath)
            .rotate()
            .resize({ width: resizeWidth, withoutEnlargement: true })
            .jpeg({ quality: 82 })
            .toBuffer();

          const storageKey = `${tripReportId}/${filename.replace(/\.[^.]+$/, ".jpg")}`;
          const { error: uploadError } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(storageKey, compressed, { contentType: "image/jpeg", upsert: true });

          if (uploadError) throw uploadError;
          reuploaded++;
          console.log(`  ↻ re-uploaded at ${resizeWidth}px: ${filename}`);
        } catch (err) {
          console.error(`  ✗ re-upload failed for ${filename}:`, err);
          failed++;
        }
      } else {
        skippedDuplicate++;
      }
      continue;
    }

    const position = interpolatePositionAtTime(trackPoints, parsed.capturedAt);
    if (!position) {
      console.warn(`  ⚠ outside GPX time range, skipping: ${filename}`);
      skippedOutOfRange++;
      continue;
    }

    if (dryRun) {
      console.log(
        `  [dry-run] ${filename} → ${parsed.mediaType} @ ${parsed.capturedAt.toISOString()} ` +
          `(${position.lat.toFixed(5)}, ${position.lng.toFixed(5)})`,
      );
      imported++;
      continue;
    }

    let filePath: string | null = null;

    if (parsed.mediaType === "photo") {
      try {
        const srcPath = path.join(mediaDir!, filename);
        const compressed = await sharp(srcPath)
          .rotate() // respect EXIF orientation before stripping metadata
          .resize({ width: resizeWidth, withoutEnlargement: true })
          .jpeg({ quality: 82 })
          .toBuffer();

        const storageKey = `${tripReportId}/${filename.replace(/\.[^.]+$/, ".jpg")}`;
        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storageKey, compressed, { contentType: "image/jpeg", upsert: true });

        if (uploadError) throw uploadError;
        filePath = storageKey;
      } catch (err) {
        console.error(`  ✗ upload failed for ${filename}:`, err);
        failed++;
        continue;
      }
    }

    const { error: insertError } = await supabase.from("media").insert({
      trip_report_id: tripReportId,
      media_type: parsed.mediaType,
      file_path: filePath,
      file_type: parsed.mediaType === "photo" ? "image/jpeg" : "video/mp4",
      lat: position.lat,
      lng: position.lng,
      taken_at: parsed.capturedAt.toISOString(),
      caption: filename,
      published: false,
    });

    if (insertError) {
      console.error(`  ✗ insert failed for ${filename}:`, insertError.message);
      failed++;
      continue;
    }

    imported++;
  }

  if (reuploaded > 0) {
    console.log(`Re-uploaded ${reuploaded} existing photo(s) at ${resizeWidth}px.`);
  }

  console.log(
    `\nDone. imported=${imported} duplicate=${skippedDuplicate} unparsed=${skippedUnparsed} ` +
      `outOfRange=${skippedOutOfRange} failed=${failed}`,
  );
  if (!dryRun && imported > 0) {
    console.log(
      `\nAll imported media is published=false. Review it in Supabase Studio (table "media"), ` +
        `then set published=true per item — and for videos, fill in external_url with the Drive share link.`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
