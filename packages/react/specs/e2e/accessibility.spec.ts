import fs from 'node:fs';
import path from 'node:path';
import { expect, expectNoViolations, test } from './helpers.js';

// Reads the list of pages from the catalogue, so a new page is always tested.
const source = fs.readFileSync(path.join(import.meta.dirname, '../../demo/catalogue.ts'), 'utf8');
const pages = ['/', ...[...source.matchAll(/^ +\['(\/[\w/-]+)'/gm)].map((match) => match[1]!)];

test('every page in the menu is tested', async ({ page }) => {
  await page.goto('/');
  const links = await page.locator('.nhsw-side-nav__link').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  expect(links).toEqual(pages);
});

test("the menu starts with the same components as the design system's site", async ({ page }) => {
  const siteMenu = fs.readFileSync(path.join(import.meta.dirname, '../../../../preview/_data/side_nav.yml'), 'utf8');
  const onSite = [...siteMenu.matchAll(/^- title: (.+?)\r?\n\s+url: \/components\/(.+)\.html/gm)]
    .map(([, title, name]) => [title, name === 'index' ? '/' : `/${name}`]);
  expect(onSite.length).toBeGreaterThan(20);

  await page.goto('/');
  const links = page.locator('.nhsw-side-nav__list').first().locator('a');
  expect(await links.evaluateAll((all) => all.map((a) => [a.textContent!.trim(), a.getAttribute('href')]))).toEqual(onSite);
});

for (const address of pages) {
  test(`${address} has no violations when it loads`, async ({ page }) => {
    await page.goto(address);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Page not found' })).toHaveCount(0);
    await expectNoViolations(page);
  });
}

for (const address of [
  '/text-input', '/textarea', '/select', '/radios', '/checkboxes', '/date-input', '/date-picker', '/autocomplete', '/file-upload',
]) {
  test(`${address} has no violations with an error showing`, async ({ page }) => {
    await page.goto(address);
    await page.getByRole('button', { name: 'Continue' }).first().click();
    await expect(page.locator('.nhsw-form-group--error .nhsw-error-message').first()).toBeVisible();
    await expectNoViolations(page);
  });
}

test('a form lists its errors, links to each field, and can be completed', async ({ page }) => {
  await page.goto('/error-summary');
  const summary = page.locator('.nhsw-error-summary');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(summary).toBeFocused();
  await expect(page).toHaveTitle(/^Error: /);
  await expect(summary.getByRole('link')).toHaveText([
    'Enter your full name', 'Enter your date of birth', 'Select a reason for your visit', 'Select how you would like to be contacted',
  ]);
  await expectNoViolations(page);

  for (const [link, id] of [
    ['Enter your full name', 'full-name'], ['Enter your date of birth', 'dob-day'], ['Select how you would like to be contacted', 'contact-1'],
  ]) {
    await summary.getByRole('link', { name: link }).click();
    await expect(page.locator(`#${id}`)).toBeFocused();
  }

  await page.getByLabel('Full name').fill('Example Person');
  await page.getByLabel('Day').fill('15');
  await page.getByLabel('Month').fill('3');
  await page.getByLabel('Year').fill('1984');
  await page.getByLabel('Reason for your visit').selectOption('check-up');
  await page.getByLabel('Email').check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Details sent' })).toBeVisible();
  await expect(page).toHaveTitle('Details sent');
  await expectNoViolations(page);
});
