/**
 * Google Pixel camera filenames encode the capture time in UTC directly in
 * the filename, e.g. `PXL_20261207_080119669.MP.jpg` was captured at
 * 2026-12-07 08:01:19.669 UTC. This lets us time-match media to a GPX track
 * without reading EXIF/video metadata.
 */

export interface ParsedPixelFilename {
  capturedAt: Date;
  mediaType: "photo" | "video";
}

const PIXEL_FILENAME_REGEX = /^PXL_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})(\d{3})/;
const VIDEO_EXTENSIONS = [".mp4", ".mov"];

export function parsePixelFilename(filename: string): ParsedPixelFilename | null {
  const match = PIXEL_FILENAME_REGEX.exec(filename);
  if (!match) return null;

  const [, year, month, day, hour, minute, second, millis] = match;
  const capturedAt = new Date(
    `${year}-${month}-${day}T${hour}:${minute}:${second}.${millis}Z`,
  );

  if (Number.isNaN(capturedAt.getTime())) return null;

  const lowerName = filename.toLowerCase();
  const mediaType: ParsedPixelFilename["mediaType"] = VIDEO_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  )
    ? "video"
    : "photo";

  return { capturedAt, mediaType };
}
