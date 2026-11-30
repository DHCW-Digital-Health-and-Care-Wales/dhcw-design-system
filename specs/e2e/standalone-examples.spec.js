const { test, expect } = require('@playwright/test');

test.describe('An example opened in a new tab', () => {
  test('shows only the example, with no site header or footer', async ({ page }) => {
    await page.goto('/examples/card-basic.html');
    await expect(page.locator('main .nhsw-card')).toBeVisible();
    await expect(page.locator('.nhsw-site-header')).toHaveCount(0);
    await expect(page.locator('.nhsw-site-footer')).toHaveCount(0);
  });

  test('shows a header example once, as the example itself', async ({ page }) => {
    await page.goto('/examples/header-default.html');
    await expect(page.locator('.nhsw-site-header')).toHaveCount(1);
    await expect(page.locator('main .nhsw-site-header')).toBeVisible();
  });
});
