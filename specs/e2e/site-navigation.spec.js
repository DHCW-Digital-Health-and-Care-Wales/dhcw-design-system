const { test, expect } = require('@playwright/test');

const NAV = '.nhsw-site-header__nav';
const barLinks = (page) => page.locator(`${NAV} .nhsw-site-header__nav-list > li:not(.nhsw-site-header__menu) a`);
const menuLinks = (page) => page.locator(`${NAV} .nhsw-site-header__menu-list a`);
const toggle = (page) => page.locator(`${NAV} .nhsw-site-header__menu-toggle`);

test.describe('Site navigation by default: never hidden, with a "More" menu', () => {
  test('shows all of the items on a wide screen, with the "More" button hidden', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto('/examples/site-navigation-default.html');

    await expect(barLinks(page)).toHaveCount(3);
    await expect(toggle(page)).toBeHidden();
  });

  test('is still there on a small screen, with the items that do not fit moved into "More"', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/examples/site-navigation-default.html');

    await expect(page.locator(NAV)).toBeVisible();
    await expect(toggle(page)).toBeVisible();
    await toggle(page).click();
    await expect(menuLinks(page).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('opting out (nav--no-menu) hides the navigation on a small screen, as it used to', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/examples/site-navigation-no-menu.html');
    await expect(page.locator(NAV)).toBeHidden();
    await expect(toggle(page)).toHaveCount(0);

    await page.setViewportSize({ width: 1000, height: 700 });
    await expect(page.locator(NAV)).toBeVisible();
  });
});

test.describe('Site navigation inside the example boxes on the component page', () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test('stays in view when the window is narrow, instead of vanishing', async ({ page }) => {
    await page.goto('/components/site-navigation.html');

    const demo = page.locator('#panel-how-to-use .nhsw-example-preview__body .nhsw-site-header__nav').first();
    await expect(demo).toBeVisible();
    await expect(demo.locator('.nhsw-site-header__nav-link').first()).toBeVisible();
  });

  test('the example opened in a new tab is also visible on a small screen', async ({ page }) => {
    await page.goto('/examples/site-navigation-default.html');
    await expect(page.locator(NAV)).toBeVisible();
  });
});

test.describe('Site navigation overflow menu variant on a wide screen', () => {
  test.use({ viewport: { width: 1000, height: 700 } });

  test('shows every item in the bar and no "More" button', async ({ page }) => {
    await page.goto('/examples/site-navigation-overflow.html');

    await expect(barLinks(page)).toHaveCount(3);
    await expect(toggle(page)).toBeHidden();
    await expect(menuLinks(page)).toHaveCount(0);
  });
});

test.describe('Site navigation overflow menu variant at 400% zoom (a 320px wide viewport)', () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test('is still there: the items that do not fit are reachable through the "More" menu, with no sideways scrolling', async ({ page }) => {
    await page.goto('/examples/site-navigation-overflow.html');

    await expect(page.locator(NAV)).toBeVisible();
    await expect(toggle(page)).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');

    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(barLinks(page)).toHaveText(['Departments']);
    await expect(menuLinks(page)).toHaveText(['Locations', 'Patient portal']);
    for (const link of await menuLinks(page).all()) {
      await expect(link).toBeVisible();
    }

    const scrollsSideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(scrollsSideways).toBe(false);
  });

  test('keeps the current page in the bar and closes the menu with Escape, returning focus to the button', async ({ page }) => {
    await page.goto('/examples/site-navigation-overflow.html');

    await expect(barLinks(page).first()).toHaveAttribute('aria-current', 'page');
    await toggle(page).click();

    await menuLinks(page).nth(1).focus();
    await page.keyboard.press('Escape');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle(page)).toBeFocused();
    await expect(menuLinks(page).first()).toBeHidden();
  });

  test('can be used from the keyboard alone', async ({ page }) => {
    await page.goto('/examples/site-navigation-overflow.html');

    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Tab');
    await expect(menuLinks(page).first()).toBeFocused();
  });

  test('an open menu pushes the content below it down instead of covering it', async ({ page }) => {
    await page.goto('/examples/site-navigation-overflow.html');

    const nav = page.locator(NAV);
    const before = (await nav.boundingBox()).height;
    await toggle(page).click();
    const after = (await nav.boundingBox()).height;
    expect(after).toBeGreaterThan(before);
  });

  test('the variant shown in the component page example box works there too', async ({ page }) => {
    await page.goto('/components/site-navigation.html');

    const demo = page.locator('#sn-overflow, .nhsw-example-preview__body:has(.nhsw-site-header__nav--overflow)').first();
    const nav = demo.locator('.nhsw-site-header__nav--overflow');
    await expect(nav).toBeVisible();
    await nav.locator('.nhsw-site-header__menu-toggle').click();
    await expect(nav.locator('.nhsw-site-header__menu-list a').first()).toBeVisible();
  });
});

test.describe('Site navigation overflow menu variant follows the available width', () => {
  test('moves items into "More" as the window narrows, and back as it widens', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto('/examples/site-navigation-overflow.html');
    await expect(barLinks(page)).toHaveCount(3);

    await page.setViewportSize({ width: 320, height: 700 });
    await expect(toggle(page)).toBeVisible();
    await expect(barLinks(page)).toHaveCount(1);

    await page.setViewportSize({ width: 1000, height: 700 });
    await expect(toggle(page)).toBeHidden();
    await expect(barLinks(page)).toHaveCount(3);
  });
});

test.describe('Secondary navigation variant', () => {
  const SECONDARY = '.nhsw-site-header__nav--secondary';
  const URL = '/examples/site-navigation-secondary.html';

  test('is a separately labelled navigation region with the current page marked', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(URL);

    const nav = page.locator(SECONDARY);
    await expect(nav).toHaveAttribute('aria-label', 'Secondary navigation');
    await expect(nav.locator('a[aria-current="page"]')).toHaveText('Incoming deliveries');
  });

  test('the badge is at least 24px tall and sits centred on its label', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(URL);

    const link = page.locator(`${SECONDARY} .nhsw-site-header__nav-link`, { hasText: 'Transfers' });
    const label = await link.locator('span').first().boundingBox();
    const badge = await link.locator('.nhsw-site-header__nav-badge').boundingBox();

    expect(badge.height).toBeGreaterThanOrEqual(24);
    const labelCentre = label.y + label.height / 2;
    const badgeCentre = badge.y + badge.height / 2;
    expect(Math.abs(labelCentre - badgeCentre)).toBeLessThanOrEqual(2);
    expect(badge.x - (label.x + label.width)).toBeLessThanOrEqual(10);
  });

  test('every link is at least 24px tall (WCAG 2.5.8)', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(URL);

    for (const link of await page.locator(`${SECONDARY} .nhsw-site-header__nav-list > li:not(.nhsw-site-header__menu) a`).all()) {
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(24);
    }
  });

  test('at 400% zoom (320px) the items that do not fit move into "More", with no sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(URL);

    const nav = page.locator(SECONDARY);
    await expect(nav).toBeVisible();
    const more = nav.locator('.nhsw-site-header__menu-toggle');
    await expect(more).toBeVisible();
    await more.click();
    await expect(nav.locator('.nhsw-site-header__menu-list a').first()).toBeVisible();

    const scrollsSideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(scrollsSideways).toBe(false);
  });

  test('can be used from the keyboard, with the yellow focus style on the focused link', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(URL);

    const link = page.locator(`${SECONDARY} .nhsw-site-header__nav-link`, { hasText: 'Wastage' });
    await link.focus();
    await expect(link).toBeFocused();
    const background = await link.locator('span').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(background).toBe('rgb(255, 235, 59)');
  });
});
