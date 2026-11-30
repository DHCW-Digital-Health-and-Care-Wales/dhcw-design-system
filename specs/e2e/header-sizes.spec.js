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
