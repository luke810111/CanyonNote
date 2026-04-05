import { expect, test } from '@playwright/test';

const TEST_EMAIL = `e2e-test-${Date.now()}@canyonnote-test.com`;
const TEST_PASSWORD = 'Test@1234567';
const TEST_DISPLAY_NAME = 'E2E 測試使用者';

test.describe('Auth flow', () => {
  test('register → login → assert session → logout', async ({ page }) => {
    // 1. 前往註冊頁
    await page.goto('/auth/register');
    await expect(page).toHaveTitle(/.+/);

    // 2. 填寫註冊表單
    await page.fill('[name="display_name"]', TEST_DISPLAY_NAME);
    await page.fill('[name="email"]', TEST_EMAIL);
    await page.fill('[name="password"]', TEST_PASSWORD);
    await page.click('[type="submit"]');

    // 3. 註冊成功後應跳回首頁
    await page.waitForURL('/');

    // 4. 首頁 navbar 應顯示已登入狀態（顯示名稱或登出按鈕）
    const logoutButton = page.locator('[data-testid="logout-button"], button:has-text("登出"), form button:has-text("登出")');
    await expect(logoutButton.first()).toBeVisible({ timeout: 5000 });

    // 5. 登出
    await logoutButton.first().click();
    await page.waitForURL('/');

    // 6. 登出後 navbar 應顯示「登入」
    const loginLink = page.locator('a[href="/auth/login"], a:has-text("登入")');
    await expect(loginLink.first()).toBeVisible({ timeout: 5000 });
  });

  test('login with wrong password shows error', async ({ page }) => {
    await page.goto('/auth/login');
    await page.fill('[name="email"]', 'nonexistent@example.com');
    await page.fill('[name="password"]', 'wrongpassword');
    await page.click('[type="submit"]');

    // 應留在登入頁且顯示錯誤訊息
    await expect(page).toHaveURL(/\/auth\/login/);
    const errorMsg = page.locator('[role="alert"], .error, p:has-text("Invalid"), p:has-text("錯誤"), p:has-text("失敗")');
    await expect(errorMsg.first()).toBeVisible({ timeout: 5000 });
  });
});
