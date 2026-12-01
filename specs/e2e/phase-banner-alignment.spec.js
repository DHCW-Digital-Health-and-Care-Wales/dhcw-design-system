const { test, expect } = require('@playwright/test');

const VARIANTS = ['', 'width', 'wide'];
const modifier = (name, variant) => (variant ? `${name} ${name}--${variant}` : name);
const navigation = (variant) => `<nav class="nhsw-site-header__nav" aria-label="Primary navigation"><div class="${modifier('nhsw-site-header__nav-container', variant)}"><ul class="nhsw-site-header__nav-list"><li><a class="nhsw-site-header__nav-link" href="#"><span>Home</span></a></li></ul></div></nav>`;
const header = (variant, inside = '') => `<header class="nhsw-site-header"><div class="${modifier('nhsw-site-header__container', variant)}"><div class="nhsw-site-header__top"><a class="nhsw-site-header__brand" href="#"><span class="nhsw-site-header__title">Service name</span></a></div></div>${inside}</header>`;
const banner = (variant) => `<div class="nhsw-phase-banner"><div class="${modifier('nhsw-phase-banner__container', variant)}"><p class="nhsw-phase-banner__content"><strong class="nhsw-phase-banner__tag">Alpha</strong><span class="nhsw-phase-banner__text">This is a new service.</span></p></div></div>`;

const offset = async (page, html) => {
  await page.evaluate((markup) => { document.body.innerHTML = markup; }, html);
  const left = async (selector) => (await page.locator(selector).boundingBox()).x;
  return Math.round(await left('.nhsw-phase-banner__tag') - await left('.nhsw-site-header__brand'));
};

const open = async (page) => {
  const response = await page.goto('/index.html');
  expect(response.status()).toBe(200);
};

for (const width of [375, 800, 1440]) {
  const inset = width < 641 ? 0 : 4;

  test(`the phase banner tag lines up with the logo when there is no navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    for (const variant of VARIANTS) {
      expect(await offset(page, header(variant) + banner(variant)), variant || 'default').toBe(0);
    }
  });

  test(`the phase banner tag stays lined up with the navigation links at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    for (const variant of VARIANTS) {
      expect(await offset(page, header(variant) + navigation(variant) + banner(variant)), `${variant || 'default'} after the header`).toBe(inset);
      expect(await offset(page, header(variant, navigation(variant)) + banner(variant)), `${variant || 'default'} inside the header`).toBe(inset);
    }
  });
}
