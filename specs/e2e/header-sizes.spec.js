const { test, expect } = require('@playwright/test');

for (const url of ['/components/buttons.html', '/prototype-kit/guides.html', '/examples/header-default.html']) {
  test(`the header has a 48px logo beside a 19px service name and a 208px search input on ${url}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto(url);
    const logo = await page.locator('.nhsw-site-header__logo img').boundingBox();
    const title = page.locator('.nhsw-site-header__title');
    const box = await title.boundingBox();
    expect(logo.height).toBe(48);
    await expect(title).toHaveCSS('font-size', '19px');
    expect(box.x).toBeGreaterThanOrEqual(logo.x + logo.width);
    expect(Math.abs(box.y + box.height / 2 - (logo.y + logo.height / 2))).toBeLessThanOrEqual(2);
    expect(Math.round((await page.locator('.nhsw-site-header__search-input').boundingBox()).width)).toBe(208);
    const fits = await page.locator('.nhsw-site-header__search-input').evaluate((input) => {
      const style = getComputedStyle(input, '::placeholder');
      const context = document.createElement('canvas').getContext('2d');
      context.font = `${style.fontSize} ${getComputedStyle(input).fontFamily}`;
      const own = getComputedStyle(input);
      return context.measureText(input.placeholder).width <= input.clientWidth - parseFloat(own.paddingLeft) - parseFloat(own.paddingRight);
    });
    expect(fits).toBe(true);
  });
}

for (const width of [320, 375]) {
  test(`the service name stays beside the logo and the page does not scroll sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/components/buttons.html');
    const logo = await page.locator('.nhsw-site-header__logo img').boundingBox();
    const title = await page.locator('.nhsw-site-header__title').boundingBox();
    expect(logo.height).toBe(48);
    expect(title.x).toBeGreaterThanOrEqual(logo.x + logo.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const url of ['/components/buttons.html', '/prototype-kit/guides.html', '/examples/header-default.html']) {
  test(`the header top bar is 88px tall on a wide screen on ${url}`, async ({ page }) => {
    for (const width of [700, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(url);
      expect((await page.locator('.nhsw-site-header__top').boundingBox()).height, `${width}px`).toBe(88);
    }
  });
}

test('on a phone the logo and search box keep 12px clear of the top and bottom of the header', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/components/buttons.html');
  const top = await page.locator('.nhsw-site-header__top').boundingBox();
  const brand = await page.locator('.nhsw-site-header__brand').boundingBox();
  const search = await page.locator('.nhsw-site-header__search').boundingBox();
  expect(Math.round(brand.y - top.y)).toBeGreaterThanOrEqual(12);
  expect(Math.round(top.y + top.height - (search.y + search.height))).toBeGreaterThanOrEqual(12);
});
