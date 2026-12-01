const { test, expect } = require('@playwright/test');

const NAV = '.nhsw-site-header__nav';
const barLinks = (page) => page.locator(`${NAV} .nhsw-site-header__nav-list > li:not(.nhsw-site-header__menu) a`);
const toggle = (page) => page.locator(`${NAV} .nhsw-site-header__menu-toggle`);

test.describe('Behaviours can be torn down and started again, as a single-page app needs', () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test('destroy puts overflowing navigation items back, and initAll moves them into the menu again', async ({ page }) => {
    await page.goto('/examples/site-navigation-default.html');
    await expect(toggle(page)).toBeVisible();
    const shownBefore = await barLinks(page).count();
    const total = await page.locator(`${NAV} a`).count();

    await page.evaluate(() => window.NhswBehaviours.destroy());
    await expect(toggle(page)).toBeHidden();
    await expect(barLinks(page)).toHaveCount(total);

    await page.setViewportSize({ width: 300, height: 700 });
    await page.setViewportSize({ width: 320, height: 700 });
    await expect(barLinks(page)).toHaveCount(total);

    await page.evaluate(() => window.NhswBehaviours.initAll());
    await expect(toggle(page)).toBeVisible();
    await expect(barLinks(page)).toHaveCount(shownBefore);
    await toggle(page).click();
    await expect(page.locator(`${NAV} .nhsw-site-header__menu-list a`).first()).toBeVisible();
  });

  test('creates a translated menu for navigation added after the page loaded', async ({ page }) => {
    await page.goto('/examples/site-navigation-default.html');
    await page.evaluate(() => {
      window.NhswBehaviours.destroy();
      document.querySelector('#maincontent').innerHTML =
        '<nav class="nhsw-site-header__nav" data-nhsw-menu-text="menu-text"><div class="nhsw-site-header__nav-container">' +
        '<ul class="nhsw-site-header__nav-list">' +
        ['Appointments', 'Prescriptions', 'Test results', 'Messages']
          .map((text) => `<li><a class="nhsw-site-header__nav-link" href="#"><span>${text}</span></a></li>`)
          .join('') +
        '</ul></div></nav>';
      window.NhswBehaviours.initAll(document.querySelector('#maincontent'));
    });

    await expect(toggle(page)).toBeVisible();
    await expect(toggle(page)).toContainText('menu-text');
  });

  test('clearing options with an exclusive checkbox fires change for each one cleared', async ({ page }) => {
    await page.goto('/examples/checkboxes-none.html');
    const exclusive = page.locator('[data-checkbox-exclusive]');
    const other = page.locator('input[type="checkbox"]:not([data-checkbox-exclusive])').first();
    await other.check();
    await other.evaluate((input) => {
      window.changes = [];
      input.addEventListener('change', () => window.changes.push(input.checked));
    });

    await exclusive.check();

    await expect(other).not.toBeChecked();
    await expect(exclusive).toBeChecked();
    expect(await page.evaluate(() => window.changes)).toEqual([false]);
  });
});

test.describe('Welsh plural forms in the browser', () => {
  test('the character count picks the form for the number remaining', async ({ page }) => {
    await page.goto('/examples/textarea-default.html');
    await page.evaluate(() => {
      const forms = ['zero', 'one', 'two', 'few', 'many', 'other']
        .map((form) => `data-nhsw-count-remaining-${form}="${form} {count}"`)
        .join(' ');
      document.querySelector('#maincontent').innerHTML =
        `<div lang="cy"><textarea id="cy-field" data-max-length="10" data-max-length-target="cy-count" ${forms}></textarea>` +
        '<div id="cy-count"></div></div>';
      window.NhswBehaviours.initAll();
    });
    const field = page.locator('#cy-field');
    const count = page.locator('.nhsw-character-count__status');

    for (const [remaining, form] of [[0, 'zero'], [1, 'one'], [2, 'two'], [3, 'few'], [6, 'many'], [4, 'other']]) {
      await field.fill('x'.repeat(10 - remaining));
      await expect(count).toHaveText(`${form} ${remaining}`);
    }
  });
});

test.describe('Date picker', () => {
  async function addPicker(page, attributes) {
    await page.goto('/examples/textarea-default.html');
    await page.addScriptTag({ url: '/dist/nhsw-date-picker.min.js' });
    await page.evaluate((entries) => {
      const hook = document.createElement('div');
      hook.className = 'nhsw-date-picker';
      hook.setAttribute('data-module', 'nhsw-date-picker');
      Object.entries(entries).forEach(([name, value]) => hook.setAttribute(name, value));
      document.querySelector('#maincontent').replaceChildren(hook);
      window.NhswDatePicker.initAll();
    }, attributes);
  }

  test('does not run markup supplied as a value or a translation', async ({ page }) => {
    const hostile = '"><img src="x" onerror="window.injected = true">';
    await addPicker(page, { 'data-value': hostile, 'data-nhsw-date-cancel': hostile });

    await expect(page.locator('.nhsw-date-picker__input')).toHaveValue(hostile);
    await page.locator('.nhsw-date-picker__toggle').click();
    await expect(page.locator('.nhsw-date-picker__cancel-button')).toHaveText(hostile);
    await expect(page.locator('#maincontent img')).toHaveCount(0);
    expect(await page.evaluate(() => window.injected)).toBeUndefined();
  });

  test('destroy removes the widget and initAll builds a single working one again', async ({ page }) => {
    await addPicker(page, { 'data-value': '15-Sep-2025' });
    await page.evaluate(() => window.NhswDatePicker.destroy());
    await expect(page.locator('.nhsw-date-picker__toggle')).toHaveCount(0);

    await page.evaluate(() => {
      window.NhswDatePicker.initAll();
      window.NhswDatePicker.initAll();
    });
    await page.locator('.nhsw-date-picker__toggle').click();
    await page.locator('[data-date="2025-09-20"]').click();
    await page.locator('.nhsw-date-picker__ok-button').click();
    await expect(page.locator('.nhsw-date-picker__input')).toHaveValue('20-Sep-2025');
  });
});
