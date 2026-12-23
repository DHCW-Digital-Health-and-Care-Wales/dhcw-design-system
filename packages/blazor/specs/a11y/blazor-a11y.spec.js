const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { expectNoViolations, ready, submitAndSeeError } = require('./helpers');

// Runs the full axe-core ruleset (WCAG 2.0/2.1/2.2 A and AA), the same rules as
// specs/e2e/accessibility.spec.js uses for the design system's own pages, against
// every page of the Blazor demo: first as it loads, then with its errors showing.

const pages = [
  '/',
  '/action-link',
  '/back-link',
  '/breadcrumbs',
  '/buttons',
  '/cards',
  '/checkboxes',
  '/date-input',
  '/details',
  '/error-summary',
  '/expander',
  '/file-upload',
  '/footer',
  '/header',
  '/inset-text',
  '/notification-banner',
  '/pagination',
  '/panel',
  '/radios',
  '/select',
  '/site-navigation',
  '/skip-link',
  '/summary-list',
  '/table',
  '/tabs',
  '/tag',
  '/textarea',
  '/text-input',
  '/warning-callout',
  // Not in the menu on the design system's site
  '/autocomplete',
  '/bottom-nav',
  '/dashboard',
  '/date-picker',
  '/error-message',
  '/fieldset',
  '/filter',
  '/hint',
  '/kbd',
  '/label',
  '/phase-banner',
  '/session-row',
  '/step-list',
  '/summary-card',
  '/timeout',
  '/warning-text',
  // Whole pages
  '/examples/service',
  '/examples/dashboard',
];

test.describe('Blazor demo: axe-core, WCAG 2.2 A and AA', () => {
  test('every page in the catalogue is tested', async ({ page }) => {
    await page.goto('/');
    const links = await page.locator('.nhsw-side-nav__link').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    expect(links).toEqual(pages);
  });

  test('the menu starts with the same components as the design system\'s site', async ({ page }) => {
    const siteMenu = fs.readFileSync(path.join(__dirname, '../../../../preview/_data/side_nav.yml'), 'utf8');
    const onSite = [...siteMenu.matchAll(/^- title: (.+?)\r?\n\s+url: \/components\/(.+)\.html/gm)]
      .map(([, title, name]) => [title, name === 'index' ? '/' : `/${name}`]);
    expect(onSite.length).toBeGreaterThan(20);

    await page.goto('/');
    const links = page.locator('.nhsw-side-nav__list').first().locator('a');
    expect(await links.evaluateAll((all) => all.map((a) => [a.textContent.trim(), a.getAttribute('href')]))).toEqual(onSite);
  });

  for (const address of pages) {
    test(`${address} has no violations when it loads`, async ({ page }) => {
      await page.goto(address);
      await ready(page);
      await expectNoViolations(page);
    });
  }

  for (const address of ['/text-input', '/textarea', '/select', '/radios', '/checkboxes', '/date-input', '/date-picker', '/autocomplete', '/file-upload']) {
    test(`${address} has no violations with an error showing`, async ({ page }) => {
      await page.goto(address);
      const continueButton = page.getByRole('button', { name: 'Continue' }).first();
      const firstNewError = page.locator('.nhsw-form-group--error .nhsw-error-message').first();
      await submitAndSeeError(page, continueButton, firstNewError);
      await expectNoViolations(page);
    });
  }

  test('the form shows an error summary that takes focus and has no violations', async ({ page }) => {
    await page.goto('/error-summary');
    const summary = page.locator('.nhsw-error-summary');
    await submitAndSeeError(page, page.getByRole('button', { name: 'Continue' }), summary);

    await expect(summary).toBeFocused();
    await expect(page).toHaveTitle(/^Error: /);
    await expect(summary.getByRole('link')).toHaveText([
      'Enter your full name',
      'Enter your date of birth',
      'Select a reason for your visit',
      'Select how you would like to be contacted',
    ]);
    await expectNoViolations(page);
  });

  test('error summary links move focus to the field with the problem', async ({ page }) => {
    await page.goto('/error-summary');
    const summary = page.locator('.nhsw-error-summary');
    await submitAndSeeError(page, page.getByRole('button', { name: 'Continue' }), summary);

    await summary.getByRole('link', { name: 'Enter your full name' }).click();
    await expect(page.getByLabel('Full name')).toBeFocused();

    await summary.getByRole('link', { name: 'Enter your date of birth' }).click();
    await expect(page.locator('#dob-day')).toBeFocused();

    await summary.getByRole('link', { name: 'Select how you would like to be contacted' }).click();
    await expect(page.locator('#contact-1')).toBeFocused();
  });

  test('a completed form has no violations', async ({ page }) => {
    await page.goto('/error-summary');
    const summary = page.locator('.nhsw-error-summary');
    await submitAndSeeError(page, page.getByRole('button', { name: 'Continue' }), summary);

    await page.getByLabel('Full name').fill('Alex Jones');
    await page.locator('#dob-day').fill('15');
    await page.locator('#dob-month').fill('3');
    await page.locator('#dob-year').fill('1984');
    await page.getByLabel('Reason for your visit').selectOption('check-up');
    await page.getByLabel('Email').check();
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Details sent' })).toBeVisible();
    await expectNoViolations(page);
  });
});

test.describe('Moving focus from the error summary', () => {
  // Runs the library's focus helper on a test page, so it doesn't depend on any one demo form.
  async function focusFieldOnPage(page, bodyHtml, id) {
    await page.goto('/');
    // Once Blazor connects, the demo moves focus to the h1 (FocusOnNavigate). Wait for that, so it
    // can't take focus away from the field during the test.
    await expect(page.locator('h1')).toBeFocused({ timeout: 20000 });
    // Add the test HTML outside the part of the page Blazor draws, so a re-render can't remove it.
    await page.evaluate((html) => {
      const area = document.createElement('div');
      area.innerHTML = html;
      document.body.append(area);
    }, bodyHtml);
    await page.evaluate(async (fieldId) => {
      const module = await import('/_content/DHCW.DesignSystem.Blazor/nhsw-blazor.js');
      module.focusField(fieldId);
    }, id);
  }

  test('a text input low down in a long fieldset is focused and on screen', async ({ page }) => {
    await focusFieldOnPage(page, `
      <fieldset class="nhsw-fieldset">
        <legend class="nhsw-fieldset__legend nhsw-h2">Your address</legend>
        <div style="height: 2000px"></div>
        <label class="nhsw-label" for="postcode">Postcode</label>
        <input class="nhsw-input" id="postcode" type="text">
      </fieldset>`, 'postcode');

    const postcode = page.locator('#postcode');
    await expect(postcode).toBeFocused();
    await expect(postcode).toBeInViewport();
  });

  test('a checkbox scrolls its question into view and is focused', async ({ page }) => {
    await focusFieldOnPage(page, `
      <div style="height: 2000px"></div>
      <fieldset class="nhsw-fieldset">
        <legend class="nhsw-fieldset__legend nhsw-h2">How would you like to be contacted?</legend>
        <input type="checkbox" id="contact-1"><label for="contact-1">Email</label>
      </fieldset>`, 'contact-1');

    await expect(page.locator('#contact-1')).toBeFocused();
    await expect(page.locator('legend')).toBeInViewport();
  });
});
