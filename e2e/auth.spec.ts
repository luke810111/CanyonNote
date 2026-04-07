import { expect, test } from '@playwright/test';

test.describe('Auth flow — Magic Link', () => {
  test('login form has only email field (no password)', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page).toHaveTitle(/.+/);

    // Email field must exist
    await expect(page.locator('input[name="email"]')).toBeVisible();

    // Password field must NOT exist
    await expect(page.locator('input[name="password"]')).toHaveCount(0);

    // Submit button must exist
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('submit valid email redirects to /auth/check-email', async ({ page }) => {
    await page.goto('/auth/login');

    await page.fill('input[name="email"]', 'test@example.com');
    await page.click('button[type="submit"]');

    // Should redirect to check-email page
    await page.waitForURL('**/auth/check-email', { timeout: 10000 });
    await expect(page).toHaveURL(/\/auth\/check-email/);
  });

  test('/auth/register redirects to /auth/login', async ({ page }) => {
    await page.goto('/auth/register');
    await page.waitForURL('**/auth/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('/auth/callback without code redirects to /auth/login with error', async ({ page }) => {
    await page.goto('/auth/callback');
    await page.waitForURL('**/auth/login**', { timeout: 5000 });
    const url = page.url();
    expect(url).toContain('/auth/login');
    expect(url).toContain('error=invalid-link');
  });

  test('/auth/setup-profile without session redirects to /auth/login', async ({ browser }) => {
    // New context = no session cookies
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/auth/setup-profile');
    await page.waitForURL('**/auth/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/auth\/login/);

    await context.close();
  });

  test('protected route /contribute redirects unauthenticated user to /auth/login', async ({ browser }) => {
    // New context = no session cookies
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/contribute');
    await page.waitForURL('**/auth/login', { timeout: 5000 });
    await expect(page).toHaveURL(/\/auth\/login/);

    await context.close();
  });
});
