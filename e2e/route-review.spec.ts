import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import { createHmac } from "node:crypto";

// Run against the isolated local fixture only. Never send synthetic identities to production.
test.describe("route review (isolated PostgreSQL + fixture Auth)", () => {
  test.skip(process.env.ROUTE_REVIEW_E2E !== "1", "Requires isolated local review backend");
  test.describe.configure({ mode: "serial" });
  const secret = "canyonnote-route-review-local-only-jwt-secret-2026";
  const ownerId = "10000000-0000-0000-0000-000000000002";
  const adminId = "10000000-0000-0000-0000-000000000001";
  const otherId = "10000000-0000-0000-0000-000000000003";
  let routeId: string;
  let tripId: string;
  let slug: string;

  function jwt(id: string) {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const parts = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
      sub: id, role: "authenticated", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600,
    })}`;
    return `${parts}.${createHmac("sha256", secret).update(parts).digest("base64url")}`;
  }
  async function signedContext(browser: Browser, id: string): Promise<BrowserContext> {
    const context = await browser.newContext();
    const value = { access_token: jwt(id), refresh_token: "local-fixture-only",
      token_type: "bearer", expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600,
      user: { id, aud: "authenticated", role: "authenticated", email: "fixture@example.invalid",
        app_metadata: {}, user_metadata: { display_name: "Fixture" } } };
    await context.addCookies([{ name: "sb-127-auth-token",
      value: `base64-${Buffer.from(JSON.stringify(value)).toString("base64url")}`,
      domain: "localhost", path: "/", httpOnly: false, sameSite: "Lax", secure: false }]);
    return context;
  }
  async function privateRows(path: string, id: string) {
    const response = await fetch(`http://127.0.0.1:55441/rest/v1/${path}`, {
      headers: { Authorization: `Bearer ${jwt(id)}` },
    });
    expect(response.ok).toBe(true);
    return response.json();
  }

  test("owner submits a new route without a filename title", async ({ browser }) => {
    const context = await signedContext(browser, ownerId);
    const page = await context.newPage();
    await page.goto("/contribute");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "2026-05-17_07-42-29 巴拉吾.gpx", mimeType: "application/gpx+xml",
      buffer: Buffer.from(`<?xml version="1.0"?><gpx version="1.1" creator="fixture" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>2026-05-17_07-42-29 巴拉吾.gpx</name><trkseg>
        <trkpt lat="22.8" lon="121.1"><ele>600</ele><time>2026-05-17T00:00:00Z</time></trkpt>
        <trkpt lat="22.81" lon="121.11"><ele>500</ele><time>2026-05-17T01:00:00Z</time></trkpt>
        <trkpt lat="22.82" lon="121.12"><ele>400</ele><time>2026-05-17T02:00:00Z</time></trkpt>
        </trkseg></trk></gpx>`),
    });
    await expect(page.getByLabel("建議溪谷名稱")).toBeVisible();
    await expect(page.getByLabel("建議溪谷名稱")).toHaveValue("");
    await page.getByLabel("建議溪谷名稱").fill("待確認巴拉吾");
    await page.getByPlaceholder("地區（例：宜蘭）").fill("台東");
    await page.getByLabel("活動類型 *", { exact: true }).selectOption("canyoning");
    await page.getByRole("button", { name: "送出投稿", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("待管理員確認 · 尚未公開")).toBeVisible();
    const routes = await privateRows("canyons?select=id,slug,review_status&name=eq.待確認巴拉吾", ownerId);
    expect(routes).toHaveLength(1);
    routeId = routes[0].id; slug = routes[0].slug;
    expect(routes[0].review_status).toBe("pending");
    const trips = await privateRows(`trip_reports?select=id&canyon_id=eq.${routeId}`, ownerId);
    tripId = trips[0].id;
    await page.getByRole("link", { name: "待確認巴拉吾", exact: true }).click();
    await expect(page.getByText("待確認路線 · 尚未公開，僅投稿者與管理員可查看。")).toBeVisible();
    const download = await context.request.get(`/api/trips/${tripId}/gpx`);
    expect(download.status()).toBe(200);
    expect(download.headers()["cache-control"]).toBe("private, no-store");
    await context.close();
  });

  test("anonymous and unrelated members cannot read pending route or GPX", async ({ browser }) => {
    for (const id of [null, otherId]) {
      const context = id ? await signedContext(browser, id) : await browser.newContext();
      const page = await context.newPage();
      await page.goto(`/canyons/${slug}`);
      // App Router streams can return HTTP 200 before notFound resolves.
      await expect(page.getByRole("heading", { name: "頁面不存在" })).toBeVisible();
      await expect(page.getByText("待確認巴拉吾", { exact: true })).toHaveCount(0);
      expect((await context.request.get(`/api/trips/${tripId}/gpx`)).status()).toBe(404);
      await page.goto("/");
      await expect(page.getByText("待確認巴拉吾", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("link", { name: /路線管理/ })).toHaveCount(0);
      if (id) {
        expect(await privateRows(`trip_reports?select=gpx_data&id=eq.${tripId}`, id)).toEqual([]);
        await page.goto("/admin/routes");
        await expect(page.getByRole("heading", { name: "頁面不存在" })).toBeVisible();
      }
      await context.close();
    }
  });

  test("admin sees notice, previews GPX, approves, and renames again", async ({ browser }) => {
    const context = await signedContext(browser, adminId);
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("link", { name: "待確認新路線 1 筆 · 路線管理" }).click();
    const article = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "待確認巴拉吾 · 台東" }) });
    await article.getByRole("link", { name: "查看地圖與探訪紀錄" }).click();
    await expect(page.getByText("待確認路線 · 尚未公開，僅投稿者與管理員可查看。")).toBeVisible();
    await page.getByRole("link", { name: "返回路線管理" }).click();
    await article.getByLabel("正式路線名稱").fill("巴拉吾");
    await article.getByRole("button", { name: "確認名稱並公開" }).click();
    await expect(page.getByRole("heading", { name: "待確認新路線 0 筆" })).toBeVisible();
    const approved = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "巴拉吾 · 台東", exact: true }) });
    await approved.getByLabel("正式路線名稱").fill("巴拉吾下段");
    await approved.getByRole("button", { name: "儲存名稱", exact: true }).click();
    await expect(page.getByRole("heading", { name: "巴拉吾下段 · 台東" })).toBeVisible();
    const rows = await privateRows(`canyons?select=name,slug,review_status&id=eq.${routeId}`, adminId);
    expect(rows[0]).toMatchObject({ name: "巴拉吾下段", slug, review_status: "approved" });
    await context.close();
  });

  test("public sees official title after approval, never filename as heading", async ({ page, request }) => {
    await page.goto(`/canyons/${slug}`);
    await expect(page.getByText("巴拉吾下段｜2026/05/17", { exact: true })).toBeVisible();
    await expect(page.getByText("2026-05-17_07-42-29 巴拉吾.gpx", { exact: true })).toHaveCount(0);
    const download = await request.get(`/api/trips/${tripId}/gpx`);
    expect(download.status()).toBe(200);
    expect(await download.text()).toContain("<name>2026-05-17_07-42-29 巴拉吾.gpx</name>");
  });
});
