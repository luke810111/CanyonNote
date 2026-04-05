import { describe, expect, it, vi } from "vitest";

import { generateSlug } from "../slug";

describe("generateSlug", () => {
  it("converts ascii text into url-safe slug", () => {
    expect(generateSlug("  Blue Pool Canyon  ")).toBe("blue-pool-canyon");
  });

  it("keeps cjk names url-safe by converting them to unicode tokens", () => {
    expect(generateSlug("白楊步道")).toBe("u767d-u694a-u6b65-u9053");
  });

  it("falls back when input cannot produce a slug", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-05T10:00:00Z"));

    expect(generateSlug("!!!")).toBe("canyon-1775383200000");

    vi.useRealTimers();
  });
});
