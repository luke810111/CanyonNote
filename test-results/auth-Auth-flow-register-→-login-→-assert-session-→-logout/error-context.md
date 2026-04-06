# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> Auth flow >> register → login → assert session → logout
- Location: e2e\auth.spec.ts:8:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-testid="logout-button"], button:has-text("登出"), form button:has-text("登出")').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-testid="logout-button"], button:has-text("登出"), form button:has-text("登出")').first()

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - button "Open Next.js Dev Tools" [ref=e7] [cursor=pointer]:
    - img [ref=e8]
  - alert [ref=e11]: 建德筆記 CanyonNote
  - generic [ref=e12]:
    - generic [ref=e13]:
      - button "導覽選單" [ref=e15]:
        - generic [ref=e16]:
          - generic [ref=e17]: 建德筆記
          - generic [ref=e18]: CANYONNOTE
      - generic [ref=e19]:
        - button "卡片總覽" [ref=e20]
        - button "全域地圖" [ref=e21]
      - generic [ref=e22]:
        - generic: 🔍
        - textbox "搜尋路線名稱…" [ref=e23]
      - generic [ref=e24]: 7 條路線
      - button "E2E 測試使用者 ▼" [ref=e26]:
        - generic [ref=e27]: E2E 測試使用者
        - generic [ref=e28]: ▼
    - main [ref=e29]:
      - generic [ref=e30]:
        - link "台東 八邊溪右股溪降 ⭐ 5/5 🪢 V3 A1 III ↕ 547 m ↔ 21.4 km" [ref=e31] [cursor=pointer]:
          - /url: /canyons/babian-right
          - generic [ref=e33]: 台東
          - generic [ref=e34]:
            - generic [ref=e35]:
              - heading "八邊溪右股溪降" [level=2] [ref=e36]
              - generic [ref=e37]: ⭐ 5/5
            - generic [ref=e38]:
              - generic "難度" [ref=e39]: 🪢 V3 A1 III
              - generic "總落差" [ref=e40]: ↕ 547 m
              - generic "距離" [ref=e41]: ↔ 21.4 km
        - link "南投 坪瀨瀑布溪降 ⭐ 4/5 🪢 V3 A1 I ↕ 181 m ↔ 4.3 km" [ref=e42] [cursor=pointer]:
          - /url: /canyons/pingsai-waterfall
          - generic [ref=e44]: 南投
          - generic [ref=e45]:
            - generic [ref=e46]:
              - heading "坪瀨瀑布溪降" [level=2] [ref=e47]
              - generic [ref=e48]: ⭐ 4/5
            - generic [ref=e49]:
              - generic "難度" [ref=e50]: 🪢 V3 A1 I
              - generic "總落差" [ref=e51]: ↕ 181 m
              - generic "距離" [ref=e52]: ↔ 4.3 km
        - link "新竹 泰崗溪支流溪降 ⭐ 4/5 🪢 V2 A3 II ↕ 530 m ↔ 15.0 km" [ref=e53] [cursor=pointer]:
          - /url: /canyons/taigang-tributary
          - generic [ref=e55]: 新竹
          - generic [ref=e56]:
            - generic [ref=e57]:
              - heading "泰崗溪支流溪降" [level=2] [ref=e58]
              - generic [ref=e59]: ⭐ 4/5
            - generic [ref=e60]:
              - generic "難度" [ref=e61]: 🪢 V2 A3 II
              - generic "總落差" [ref=e62]: ↕ 530 m
              - generic "距離" [ref=e63]: ↔ 15.0 km
        - link "南投 龍鳳瀑布 🪢 — ↕ 232 m ↔ 6.0 km" [ref=e64] [cursor=pointer]:
          - /url: /canyons/u9f8d-u9cf3-u7011-u5e03
          - generic [ref=e66]: 南投
          - generic [ref=e67]:
            - heading "龍鳳瀑布" [level=2] [ref=e69]
            - generic [ref=e70]:
              - generic "難度" [ref=e71]: 🪢 —
              - generic "總落差" [ref=e72]: ↕ 232 m
              - generic "距離" [ref=e73]: ↔ 6.0 km
        - link "桃園 西布喬溪 🪢 V1 A1 II ↕ 1302 m ↔ 12.2 km" [ref=e74] [cursor=pointer]:
          - /url: /canyons/u897f-u5e03-u55ac-u6eaa
          - generic [ref=e76]: 桃園
          - generic [ref=e77]:
            - heading "西布喬溪" [level=2] [ref=e79]
            - generic [ref=e80]:
              - generic "難度" [ref=e81]: 🪢 V1 A1 II
              - generic "總落差" [ref=e82]: ↕ 1302 m
              - generic "距離" [ref=e83]: ↔ 12.2 km
        - link "苗栗 麻必浩溪 🪢 — ↕ 196 m ↔ 1.9 km" [ref=e84] [cursor=pointer]:
          - /url: /canyons/u9ebb-u5fc5-u6d69-u6eaa
          - generic [ref=e86]: 苗栗
          - generic [ref=e87]:
            - heading "麻必浩溪" [level=2] [ref=e89]
            - generic [ref=e90]:
              - generic "難度" [ref=e91]: 🪢 —
              - generic "總落差" [ref=e92]: ↕ 196 m
              - generic "距離" [ref=e93]: ↔ 1.9 km
        - link "南投 沙里仙溪 🪢 — ↕ 2172 m ↔ 12.7 km" [ref=e94] [cursor=pointer]:
          - /url: /canyons/u6c99-u91cc-u4ed9-u6eaa
          - generic [ref=e96]: 南投
          - generic [ref=e97]:
            - heading "沙里仙溪" [level=2] [ref=e99]
            - generic [ref=e100]:
              - generic "難度" [ref=e101]: 🪢 —
              - generic "總落差" [ref=e102]: ↕ 2172 m
              - generic "距離" [ref=e103]: ↔ 12.7 km
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | 
  3  | const TEST_EMAIL = `e2e-test-${Date.now()}@canyonnote-test.com`;
  4  | const TEST_PASSWORD = 'Test@1234567';
  5  | const TEST_DISPLAY_NAME = 'E2E 測試使用者';
  6  | 
  7  | test.describe('Auth flow', () => {
  8  |   test('register → login → assert session → logout', async ({ page }) => {
  9  |     // 1. 前往註冊頁
  10 |     await page.goto('/auth/register');
  11 |     await expect(page).toHaveTitle(/.+/);
  12 | 
  13 |     // 2. 填寫註冊表單
  14 |     await page.fill('[name="display_name"]', TEST_DISPLAY_NAME);
  15 |     await page.fill('[name="email"]', TEST_EMAIL);
  16 |     await page.fill('[name="password"]', TEST_PASSWORD);
  17 |     await page.click('[type="submit"]');
  18 | 
  19 |     // 3. 註冊成功後應跳回首頁
  20 |     await page.waitForURL('/');
  21 | 
  22 |     // 4. 首頁 navbar 應顯示已登入狀態（顯示名稱或登出按鈕）
  23 |     const logoutButton = page.locator('[data-testid="logout-button"], button:has-text("登出"), form button:has-text("登出")');
> 24 |     await expect(logoutButton.first()).toBeVisible({ timeout: 5000 });
     |                                        ^ Error: expect(locator).toBeVisible() failed
  25 | 
  26 |     // 5. 登出
  27 |     await logoutButton.first().click();
  28 |     await page.waitForURL('/');
  29 | 
  30 |     // 6. 登出後 navbar 應顯示「登入」
  31 |     const loginLink = page.locator('a[href="/auth/login"], a:has-text("登入")');
  32 |     await expect(loginLink.first()).toBeVisible({ timeout: 5000 });
  33 |   });
  34 | 
  35 |   test('login with wrong password shows error', async ({ page }) => {
  36 |     await page.goto('/auth/login');
  37 |     await page.fill('[name="email"]', 'nonexistent@example.com');
  38 |     await page.fill('[name="password"]', 'wrongpassword');
  39 |     await page.click('[type="submit"]');
  40 | 
  41 |     // 應留在登入頁且顯示錯誤訊息
  42 |     await expect(page).toHaveURL(/\/auth\/login/);
  43 |     const errorMsg = page.locator('[role="alert"], .error, p:has-text("Invalid"), p:has-text("錯誤"), p:has-text("失敗")');
  44 |     await expect(errorMsg.first()).toBeVisible({ timeout: 5000 });
  45 |   });
  46 | });
  47 | 
```