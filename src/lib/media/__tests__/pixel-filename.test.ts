import { describe, expect, it } from "vitest";
import { parsePixelFilename } from "@/lib/media/pixel-filename";

describe("parsePixelFilename", () => {
  it("parses a photo filename into a UTC timestamp", () => {
    const result = parsePixelFilename("PXL_20261207_080119669.MP.jpg");
    expect(result).not.toBeNull();
    expect(result!.mediaType).toBe("photo");
    expect(result!.capturedAt.toISOString()).toBe("2026-12-07T08:01:19.669Z");
  });

  it("parses a video filename and marks it as video", () => {
    const result = parsePixelFilename("PXL_20261207_071616174.mp4");
    expect(result).not.toBeNull();
    expect(result!.mediaType).toBe("video");
    expect(result!.capturedAt.toISOString()).toBe("2026-12-07T07:16:16.174Z");
  });

  it("returns null for filenames that don't match the Pixel convention", () => {
    expect(parsePixelFilename("IMG_1234.jpg")).toBeNull();
    expect(parsePixelFilename("random-file.png")).toBeNull();
  });
});
