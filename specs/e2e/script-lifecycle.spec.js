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

test.describe('Filter (ST-017): single-page apps start and stop it with initAll and destroy', () => {
  const { useFilterService, renderFilter } = require('./support/filter-service');
  const GROUPS = [{
    type: 'checkboxes',
    params: {
      idPrefix: 'test-set',
      name: 'test-set',
      fieldset: { legend: { text: 'Test set' } },
      items: [{ text: 'ECG', value: 'ecg' }, { text: 'Haematology', value: 'haematology' }],
    },
  }];
  const markup = (extra = {}) => renderFilter({ id: 'test-filter', action: '/service/test-results', clearHref: '/service/test-results', groups: GROUPS, ...extra });
  const applied = (names) => names.map((text) => ({ text, removeHref: `/service/test-results?removed=${text}` }));
  const toggle = (page, id = 'test-filter') => page.locator(`#${id}-toggle`);
  const panel = (page, id = 'test-filter') => page.locator(`#${id}-panel`);

  async function addFilters(page, html) {
    await page.goto('/examples/textarea-default.html');
    await page.evaluate((h) => {
      document.querySelector('#maincontent').innerHTML = `<div id="app">${h}</div><h2 id="results" tabindex="-1">Results</h2>`;
    }, html);
  }

  test('Filters added after the page has loaded work once started', async ({ page }) => {
    await addFilters(page, markup());
    await expect(toggle(page)).toBeHidden();
    await page.evaluate(() => window.NhswBehaviours.initAll(document.querySelector('#app')));
    await expect(toggle(page)).toBeVisible();
    await expect(panel(page)).toBeHidden();
    await toggle(page).click();
    await expect(panel(page)).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.nhsw-filter__clear')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('.nhsw-filter__clear')).not.toHaveAttribute('href', /.*/);
  });

  test('Starting the filters twice does not double their behaviour', async ({ page }) => {
    await addFilters(page, markup());
    await page.evaluate(() => {
      window.NhswBehaviours.initAll(document.querySelector('#app'));
      window.NhswBehaviours.initAll(document.querySelector('#app'));
      window.NhswBehaviours.initAll();
    });
    await toggle(page).click();
    await expect(panel(page)).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  });

  test('Stopping the filters removes their behaviour and puts back the markup', async ({ page }) => {
    await addFilters(page, markup({ applied: applied(['ECG']) }));
    const rendered = await page.locator('#test-filter').evaluate((el) => el.outerHTML);
    await page.evaluate(() => window.NhswBehaviours.initAll(document.querySelector('#app')));
    await toggle(page).click();
    await page.evaluate(() => window.NhswBehaviours.destroy(document.querySelector('#app')));

    expect(await page.locator('#test-filter').evaluate((el) => el.outerHTML)).toBe(rendered);
    await expect(toggle(page)).toBeHidden();
    await expect(page.locator('.nhsw-filter__title')).toBeVisible();
    await expect(panel(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
    await expect(page.getByLabel('Haematology')).toBeVisible();
  });

  test('Filters work again after being stopped and started again', async ({ page }) => {
    const requests = await useFilterService(page);
    await page.goto('/service/test-results?test-set=ecg');
    await page.evaluate(() => {
      window.NhswBehaviours.destroy();
      window.NhswBehaviours.initAll();
    });
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await page.getByLabel('Haematology').check();
    await Promise.all([page.waitForURL(/#test-filter$/), page.getByRole('button', { name: 'Apply filters' }).click()]);
    expect(requests[requests.length - 1].query.getAll('test-set')).toEqual(['ecg', 'haematology']);
    expect(requests).toHaveLength(2);
    await expect(page.locator('.nhsw-filter__chip-text')).toHaveText(['ECG', 'Haematology']);
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 2 filters applied$/);
  });

  test('Stopping one set of filters leaves others on the page working', async ({ page }) => {
    await addFilters(page, markup() + renderFilter({ id: 'other-filter', action: '/x', groups: [{ type: 'search', params: { id: 'other-search', name: 'q', label: { text: 'Search' } } }] }));
    await page.evaluate(() => {
      window.NhswBehaviours.initAll();
      window.NhswBehaviours.destroy(document.querySelector('#test-filter'));
    });
    await expect(toggle(page)).toBeHidden();
    await toggle(page, 'other-filter').click();
    await expect(panel(page, 'other-filter')).toBeVisible();
    await toggle(page, 'other-filter').click();
    await expect(panel(page, 'other-filter')).toBeHidden();
  });

  test('After the page replaces the filters without reloading I still know where I am (no focusToggle)', async ({ page }) => {
    await addFilters(page, markup({ applied: applied(['ECG', 'Haematology']) }));
    await page.evaluate(() => window.NhswBehaviours.initAll(document.querySelector('#app')));
    await page.getByRole('link', { name: 'Remove filter: Haematology' }).focus();

    const next = markup({ applied: applied(['ECG']) });
    await page.evaluate((h) => {
      const app = document.querySelector('#app');
      window.NhswBehaviours.destroy(app);
      app.innerHTML = h;
      window.NhswBehaviours.initAll(app);
    }, next);

    await expect(toggle(page)).toBeFocused();
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 1 filter applied$/);
  });

  test('focusToggle focuses the toggle once after a re-render', async ({ page }) => {
    await addFilters(page, markup({ applied: applied(['ECG']), focusToggle: true }));
    await page.evaluate(() => window.NhswBehaviours.initAll(document.querySelector('#app')));
    await expect(toggle(page)).toBeFocused();
    await page.locator('#results').focus();
    await page.evaluate(() => {
      window.NhswBehaviours.destroy(document.querySelector('#app'));
      window.NhswBehaviours.initAll(document.querySelector('#app'));
    });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await expect(page.locator('#results')).toBeFocused();
  });

  test('Restoring focus never takes it from somewhere else', async ({ page }) => {
    await addFilters(page, markup({ applied: applied(['ECG']) }));
    await page.evaluate(() => window.NhswBehaviours.initAll(document.querySelector('#app')));
    await toggle(page).focus();
    await page.evaluate((h) => {
      const app = document.querySelector('#app');
      window.NhswBehaviours.destroy(app);
      app.innerHTML = h;
      document.querySelector('#results').focus();
      window.NhswBehaviours.initAll(app);
    }, markup());
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await expect(page.locator('#results')).toBeFocused();
  });

  test('Filters started without a reload open or closed as the service chose', async ({ page }) => {
    await addFilters(page, markup({ open: true }));
    await page.evaluate(() => window.NhswBehaviours.initAll(document.querySelector('#app')));
    await expect(panel(page)).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await toggle(page).click();
    await expect(panel(page)).toBeHidden();
  });
});
