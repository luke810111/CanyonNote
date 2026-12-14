import { describe, expect, it } from "vitest";
import { tripTitle, validateOfficialName } from "../titles";

describe("route names and trip titles", () => {
  it("derives titles from the official route and date, not GPX", () => {
    expect(tripTitle("巴拉吾", "2026-05-17")).toBe("巴拉吾｜2026/05/17");
    expect(tripTitle("巴拉吾下段", "2026-05-17")).toBe("巴拉吾下段｜2026/05/17");
  });
  it.each(["", "  ", "2026-04-25_07-34-56知本支流.gpx", "2026-05-17_07-42-29 巴拉吾",
    "巴拉吾.GPX", "溪".repeat(101)])("rejects invalid or filename-like names: %s", (name) => {
    expect(validateOfficialName(name)).not.toBeNull();
  });
  it.each(["知本支流", " 巴拉吾 ", "巴拉吾下段", "溪".repeat(100)])("accepts a route name: %s", (name) => {
    expect(validateOfficialName(name)).toBeNull();
  });
});
