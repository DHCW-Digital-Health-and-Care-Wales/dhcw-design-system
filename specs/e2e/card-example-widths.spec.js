const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const EXAMPLES = path.resolve(__dirname, '../../preview/examples');
const names = fs.readdirSync(EXAMPLES).filter((name) => name.startsWith('card-'));
const widthOfFirstCard = async (locator) => Math.round((await locator.locator('.nhsw-card').first().boundingBox()).width);

test('each card example opened in a new tab is about the size of its preview on the cards page', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components/cards.html');
  const previews = await page.evaluate(() => {
    document.querySelectorAll('.nhsw-tabs__panel--hidden').forEach((panel) => panel.classList.remove('nhsw-tabs__panel--hidden'));
    return [...document.querySelectorAll('.nhsw-example-preview')].flatMap((preview) => {
      const link = preview.querySelector('.nhsw-example-preview__toolbar a');
      const card = preview.querySelector('.nhsw-example-preview__body .nhsw-card');
      return link && card ? [{ url: link.getAttribute('href'), width: Math.round(card.getBoundingClientRect().width) }] : [];
    });
  });
  expect(previews.length).toBeGreaterThan(10);
  for (const { url, width } of previews) {
    await page.goto(url);
    expect(Math.abs((await widthOfFirstCard(page.locator('main'))) - width), `${url}: preview ${width}px`).toBeLessThanOrEqual(80);
  }
});

test('card examples use the 960px container', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1920, height: 900 });
  for (const name of names) {
    await page.goto(`/examples/${name}`);
    expect(Math.round((await page.locator('main .nhsw-width-container').boundingBox()).width), name).toBe(960);
  }
});

test('card examples fill a phone screen without scrolling sideways', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 375, height: 800 });
  for (const name of names) {
    await page.goto(`/examples/${name}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), name).toBeLessThanOrEqual(0);
    if (name !== 'card-top-task.html') expect(await widthOfFirstCard(page.locator('main')), name).toBe(343);
  }
});

test('examples that are not cards stay the full width of the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/examples/table-basic.html');
  await expect(page.locator('main .nhsw-fluid-container')).toHaveCount(1);
  await expect(page.locator('main .nhsw-width-container')).toHaveCount(0);
});
