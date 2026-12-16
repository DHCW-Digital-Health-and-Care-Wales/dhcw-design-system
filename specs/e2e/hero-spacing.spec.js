const { test, expect } = require('@playwright/test');

test('the hero has 48px above and below, 24px under its title and 32px under its text', async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    const hero = page.locator('.nhsw-site-header__hero');
    await expect(hero).toHaveCSS('padding-top', '48px');
    await expect(hero).toHaveCSS('padding-bottom', '48px');
    await expect(hero.locator('.nhsw-site-header__hero-title')).toHaveCSS('margin-bottom', '24px');
    await expect(hero.locator('.nhsw-site-header__hero-text')).toHaveCSS('margin-bottom', '32px');
  }
});
