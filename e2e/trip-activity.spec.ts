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
      await page.getByRole("tab", { name: "影像（1）", exact: true }).click();
      await expect(page.getByAltText("溯溪測試照片")).toBeVisible();
      await page.getByRole("button", { name: "查看照片", exact: true }).click();
      await expect(page.getByAltText("溯溪測試照片")).toHaveCount(2);
      await page.getByRole("combobox", { name: "探訪紀錄", exact: true }).selectOption(descentId);
      await page.getByRole("tab", { name: "溪谷資訊", exact: true }).click();
      await expect(summary).toHaveAttribute("data-trip-id", descentId);
      await expect(summary).toContainText("3 km");
      await expect(summary).toContainText("V3 A4 III");
      await expect(page.getByAltText("溯溪測試照片")).toHaveCount(0);
      await page.getByRole("tab", { name: "影像（1）", exact: true }).click();
      await expect(page.getByAltText("溪降測試照片")).toHaveCount(1);
      await page.screenshot({ path: test.info().outputPath(`media-${viewport.width}.png`), fullPage: true });
      await page.getByRole("combobox", { name: "探訪紀錄", exact: true }).selectOption("30000000-0000-0000-0000-000000000012");
      await expect(page.getByRole("tab", { name: "影像（0）", exact: true })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByText("這次探訪尚無公開影像", { exact: true })).toBeVisible();
      await expect(page.getByAltText("溪降測試照片")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("sidebar tabs resize together, retain map and support reverse elevation inspection", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.route("**/storage/v1/object/**", (route) => route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="green"/></svg>',
    }));
    await page.goto(`/canyons/activity-fixture?trip=${descentId}`);
    const sidebar = page.getByTestId("canyon-sidebar");
    const separator = page.getByRole("separator", { name: "調整溪谷側欄寬度" });
    await expect(separator).toHaveAttribute("aria-valuenow", "33");
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await page.locator(".leaflet-container").evaluate((node) => node.setAttribute("data-mounted", "yes"));
    const box = (await separator.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 100);
    await page.mouse.down();
    await page.mouse.move(20, box.y + 100, { steps: 12 });
    await page.mouse.up();
    await expect(separator).toHaveAttribute("aria-valuenow", "67");
    const width = (await sidebar.boundingBox())!.width;
    const mapWidth = (await page.locator(".leaflet-container").boundingBox())!.width;
    expect(width / (width + mapWidth)).toBeCloseTo(2 / 3, 2);
    await page.getByRole("tab", { name: "影像（1）" }).click();
    await page.getByRole("button", { name: "查看照片", exact: true }).click();
    await expect(page.getByAltText("溪降測試照片")).toHaveCount(2);
    expect((await sidebar.boundingBox())!.width).toBeCloseTo(width, 0);
    await page.screenshot({ path: test.info().outputPath("sidebar-max-width.png"), fullPage: true });
    await page.getByRole("tab", { name: "溪谷資訊", exact: true }).click();
    await expect(page.locator(".leaflet-container")).toHaveAttribute("data-mounted", "yes");
    await separator.focus();
    await page.keyboard.press("Home");
    await expect(separator).toHaveAttribute("aria-valuenow", "25");
    await page.keyboard.press("ArrowLeft");
    await expect(separator).toHaveAttribute("aria-valuenow", "28");

    // Photo selection flies to the photo; reload to restore the whole track
    // before testing hover, and verify the resized width survived reload.
    await page.reload();
    await expect(separator).toHaveAttribute("aria-valuenow", "28");
    // Inspect the actual projected track, not an arbitrary map coordinate.
    await page.waitForFunction(() => document.querySelector(".leaflet-overlay-pane path.leaflet-interactive"));
    const point = await page.locator(".leaflet-overlay-pane path.leaflet-interactive").first().evaluate((node) => {
      const path = node as SVGPathElement;
      const p = path.getPointAtLength(path.getTotalLength() * 0.75);
      const screen = new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM()!);
      return { x: screen.x, y: screen.y };
    });
    await page.mouse.move(point.x, point.y);
    await expect(page.getByTestId("track-inspection-readout")).toContainText("200 m");
    await expect(page.locator(".recharts-reference-dot")).toBeVisible();
    // Forward direction remains available after reverse inspection.
    await page.locator(".recharts-wrapper").first().hover({ position: { x: 100, y: 80 } });
    await expect(page.getByTestId("track-inspection-readout")).toBeVisible();
  });

  for (const width of [1440, 390]) {
    test(`map detail entry stays visible at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/?view=map");
      await page.getByPlaceholder("搜尋路線名稱…").fill("活動測試溪");
      const link = page.getByRole("link", { name: "前往 活動測試溪 溪谷頁", exact: true });
      await expect(link).toBeVisible();
      await expect(link).toContainText("查看溪谷詳情");
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/canyons/activity-fixture\\?trip=${descentId}$`));
    });
  }

  test("touch selects a track point without opening the folded chart or resizing horizontally", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(`/canyons/activity-fixture?trip=${descentId}`);
    const map = page.locator(".leaflet-container");
    await expect(map).toBeVisible();
    await expect(page.getByRole("separator", { name: "調整溪谷側欄寬度" })).toBeHidden();
    await expect(page.getByRole("button", { name: "展開海拔高度圖" })).toBeVisible();
    await expect(page.locator(".leaflet-bottom.leaflet-right")).toHaveCSS("bottom", "32px");
    const point = await page.locator(".leaflet-overlay-pane path.leaflet-interactive").first().evaluate((node) => {
      const path = node as SVGPathElement;
      const p = path.getPointAtLength(path.getTotalLength() * 0.75);
      const screen = new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM()!);
      return { x: screen.x, y: screen.y };
    });
    await page.touchscreen.tap(point.x, point.y);
    await expect(page.getByRole("button", { name: "展開海拔高度圖" })).toBeVisible();
    await page.getByRole("button", { name: "展開海拔高度圖" }).click();
    await expect(page.locator(".leaflet-bottom.leaflet-right")).toHaveCSS("bottom", "228px");
    await expect(page.getByTestId("track-inspection-readout")).toContainText("200 m");
    const box = (await map.boundingBox())!;
    // Stay clear of the layer picker and zoom controls when tapping blank map.
    await page.touchscreen.tap(box.x + 35, box.y + 140);
    await expect(page.getByTestId("track-inspection-readout")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath("touch-map.png"), fullPage: true, animations: "disabled" });
    await context.close();
  });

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
