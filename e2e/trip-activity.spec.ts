import { expect, test, type Browser } from "@playwright/test";
// Reuse only the isolated fixture's signed identities; never production Auth.
import { session } from "./fixtures/route-review-backend.mjs";

const descentId = "30000000-0000-0000-0000-000000000010";
const ascentId = "30000000-0000-0000-0000-000000000011";

async function ownerPage(browser: Browser) {
  const context = await browser.newContext();
  await context.addCookies([{
    name: "sb-127-auth-token",
    value: `base64-${Buffer.from(JSON.stringify(session("owner"))).toString("base64url")}`,
    domain: "localhost", path: "/", httpOnly: false, sameSite: "Lax", secure: false,
  }]);
  return { context, page: await context.newPage() };
}

test.describe("personal trip activities (isolated)", () => {
  test.skip(process.env.ROUTE_REVIEW_E2E !== "1", "Requires isolated local backend");
  test.describe.configure({ mode: "serial" });

  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    test(`filter and selected-trip summary/media stay aligned at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("**/storage/v1/object/**", (route) => route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="green"/></svg>',
      }));
      await page.goto("/?view=cards");
      const filter = page.getByLabel("活動類型篩選");
      await filter.selectOption("river_tracing");
      await expect(page.getByRole("link").filter({ has: page.getByRole("heading", { name: "純溪降測試溪", exact: true }) })).toHaveCount(0);
      const card = page.getByRole("link").filter({ has: page.getByRole("heading", { name: "活動測試溪", exact: true }) });
      await expect(card).toContainText("8.0 km");
      await expect(card).toHaveAttribute("href", `/canyons/activity-fixture?trip=${ascentId}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await card.click();
      const summary = page.getByTestId("trip-summary");
      await expect(summary).toHaveAttribute("data-trip-id", ascentId);
      await expect(summary).toContainText("2026-05-18 · 溯溪");
      await expect(summary).toContainText("8 km");
      await expect(summary).toContainText("未評級");
      await expect(page.getByText("入溪點未記錄", { exact: true })).toBeVisible();
      await expect(page.getByText("出溪點未記錄", { exact: true })).toBeVisible();
      await expect(page.getByAltText("溯溪測試照片")).toBeVisible();
      await page.getByRole("button", { name: "查看照片", exact: true }).click();
      await expect(page.getByAltText("溯溪測試照片")).toHaveCount(2);
      await page.getByRole("button", { name: "切換到 活動測試溪｜2026/05/17 GPX", exact: true }).click();
      await expect(summary).toHaveAttribute("data-trip-id", descentId);
      await expect(summary).toContainText("3 km");
      await expect(summary).toContainText("V3 A4 III");
      await expect(page.getByAltText("溯溪測試照片")).toHaveCount(0);
      await expect(page.getByAltText("溪降測試照片")).toHaveCount(1);
      expect(errors).toEqual([]);
    });
  }

  test("map selection resets when activity excludes the selected trip", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "全域地圖", exact: true }).click();
    await page.getByPlaceholder("搜尋路線名稱…").fill("活動測試溪");
    const summary = page.getByTestId("trip-summary");
    await expect(summary).toHaveAttribute("data-trip-id", descentId);
    await page.getByLabel("活動類型篩選").selectOption("river_tracing");
    await expect(summary).toHaveAttribute("data-trip-id", ascentId);
    await expect(summary).toContainText("8 km");
    await page.getByLabel("活動類型篩選").selectOption("mixed");
    await expect(summary).toContainText("混合");
    await expect(summary).toContainText("5 km");
    await page.getByPlaceholder("搜尋路線名稱…").fill("純溪降測試溪");
    await expect(summary).toHaveCount(0);
  });

  test("owner edits activity and old descent grade is explicitly cleared", async ({ browser }) => {
    const { context, page } = await ownerPage(browser);
    await page.goto(`/trip-reports/${descentId}/edit`);
    await expect(page.getByLabel("活動類型 *", { exact: true })).toHaveValue("canyoning");
    await page.getByLabel("活動類型 *", { exact: true }).selectOption("river_tracing");
    await expect(page.getByText(/已變更活動類型：難度欄位已清空/)).toBeVisible();
    await expect(page.locator('[name="v_rating"]')).toHaveCount(0);
    await page.getByRole("button", { name: "儲存修改", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await page.goto(`/trip-reports/${descentId}/edit`);
    await expect(page.getByLabel("活動類型 *", { exact: true })).toHaveValue("river_tracing");
    await page.getByLabel("活動類型 *", { exact: true }).selectOption("canyoning");
    await expect(page.locator('[name="v_rating"]')).toHaveValue("");
    await expect(page.locator('[name="a_rating"]')).toHaveValue("");
    await expect(page.locator('[name="t_rating"]')).toHaveValue("");
    await page.getByRole("button", { name: "儲存修改", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await context.close();
  });

  test("owner submits ascent with GPX and no invented difficulty", async ({ browser }) => {
    const { context, page } = await ownerPage(browser);
    await page.goto("/contribute");
    await expect(page.getByRole("button", { name: "送出投稿", exact: true })).toBeDisabled();
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "activity-fixture.gpx", mimeType: "application/gpx+xml",
      buffer: Buffer.from('<?xml version="1.0"?><gpx version="1.1" creator="fixture" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>活動測試溪</name><trkseg><trkpt lat="24" lon="121"><ele>100</ele><time>2026-05-20T00:00:00Z</time></trkpt><trkpt lat="24.01" lon="121.01"><ele>200</ele><time>2026-05-20T01:00:00Z</time></trkpt></trkseg></trk></gpx>'),
    });
    const activity = page.getByLabel("活動類型 *", { exact: true });
    await expect(activity).toHaveValue("");
    await expect(activity).toHaveAttribute("required", "");
    await activity.selectOption("river_tracing");
    await page.locator('[name="canyon_mode"]').selectOption("select");
    await page.locator('[name="canyon_id"]').selectOption("20000000-0000-0000-0000-000000000010");
    await page.getByRole("button", { name: "送出投稿", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    const response = await context.request.get("http://127.0.0.1:55441/rest/v1/trip_reports?trip_date=eq.2026-05-20&select=activity_type,v_rating,a_rating,t_rating", {
      headers: { Authorization: `Bearer ${session("owner").access_token}` },
    });
    expect(await response.json()).toEqual([{ activity_type: "river_tracing", v_rating: null, a_rating: null, t_rating: null }]);
    await context.close();
  });
});
