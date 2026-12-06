const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { useFilterService } = require('./support/filter-service');

// ST-017 filter in a real browser. Most tests use a stand-in service (support/filter-service.js)
// that renders the real nhswFilter macro and reloads with the filters in the address, as a
// full-page service does, so "the service is given" is the request it receives. Scenario
// names are quoted from story.feature, ui-spec.md section 5, journey.md section 8 and
// a11y-review.md. Lifecycle (single-page app) cases are in script-lifecycle.spec.js.

const ROOT = '#test-filter';
const TEST_RESULTS = '/service/test-results';
const DATES = '/service/test-results-dates';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const toggle = (page) => page.locator('#test-filter-toggle');
const panel = (page) => page.locator('#test-filter-panel');
const chips = (page) => page.locator(`${ROOT} .nhsw-filter__chip-text`);
const clear = (page) => page.locator(`${ROOT} .nhsw-filter__clear`);
const applyButton = (page) => page.locator(`${ROOT} button[type="submit"]`);
const last = (requests) => requests[requests.length - 1].query;
const sorted = (query) => [...query.entries()].filter(([name]) => name !== 'test-filter-applied').map(([k, v]) => `${k}=${v}`).sort();

async function open(page) {
  await toggle(page).click();
  await expect(panel(page)).toBeVisible();
}
async function apply(page) {
  await Promise.all([page.waitForURL(/#test-filter$/), applyButton(page).click()]);
  await page.waitForLoadState('load');
}
async function follow(page, locator) {
  await Promise.all([page.waitForURL(/#test-filter$/), locator.click()]);
  await page.waitForLoadState('load');
}
const chip = (page, name) => page.locator(`${ROOT} .nhsw-filter__chip`, { has: page.locator('.nhsw-filter__chip-text', { hasText: new RegExp(`^${name}$`) }) });
async function enterDates(page, [sd, sm, sy], [ed, em, ey]) {
  await page.getByLabel('Choose specific dates').check();
  const start = page.locator('#date-start-day').locator('xpath=ancestor::fieldset[1]');
  const end = page.locator('#date-end-day').locator('xpath=ancestor::fieldset[1]');
  await start.getByLabel('Day').fill(sd);
  await start.getByLabel('Month').fill(sm);
  await start.getByLabel('Year').fill(sy);
  await end.getByLabel('Day').fill(ed);
  await end.getByLabel('Month').fill(em);
  await end.getByLabel('Year').fill(ey);
}
const frames = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));

let requests;
test.beforeEach(async ({ page }) => {
  requests = await useFilterService(page);
});

test.describe('Rule: Filters change nothing until I apply them', () => {
  test('Apply several filters at once', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('ECG').check();
    await page.getByLabel('Haematology').check();
    await page.getByLabel('Last 3 months').check();
    await apply(page);

    expect(sorted(last(requests))).toEqual(['date=3m', 'search=', 'status=', 'test-set=ecg', 'test-set=haematology']);
    await expect(chips(page)).toHaveText(['ECG', 'Haematology', 'Last 3 months']);
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 3 filters applied$/);
    await expect(toggle(page)).toContainText('Filters (3)');
  });

  test('Choosing filters does not change the results before I apply them', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const address = page.url();
    await open(page);
    await page.getByLabel('Haematology').check();
    await page.getByLabel('Last 6 months').check();
    await page.getByLabel('Status').selectOption('final');

    expect(requests).toHaveLength(1);
    expect(page.url()).toBe(address);
    await expect(page.locator('#results')).toHaveText('No filters');
    await expect(chips(page)).toHaveCount(0);
  });

  test('A search term is applied with the other filters', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('Search test results').fill('potassium');
    await page.getByLabel('Biochemistry').check();
    await apply(page);

    expect(last(requests).get('search')).toBe('potassium');
    expect(last(requests).getAll('test-set')).toEqual(['biochemistry']);
    await expect(chips(page)).toHaveText(['Search: potassium', 'Biochemistry']);
  });

  test('A search term is applied by pressing Enter in the search field', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('Search test results').fill('potassium');
    await Promise.all([page.waitForURL(/#test-filter$/), page.getByLabel('Search test results').press('Enter')]);
    expect(last(requests).get('search')).toBe('potassium');
  });

  test('The search looks through the results, not the list of options', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('Search test results').fill('ECG');
    for (const option of ['Biochemistry', 'ECG', 'Haematology', 'Microbiology', 'Radiology']) {
      await expect(page.getByLabel(option, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('listbox')).toHaveCount(0);
    expect(requests).toHaveLength(1);
  });

  test('A choice from a list of options is applied', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('Status').selectOption({ label: 'Final' });
    await apply(page);
    expect(last(requests).get('status')).toBe('final');
    await expect(chips(page)).toHaveText(['Status: Final']);
  });

  test('A custom date range is applied (fixture with specific dates turned on)', async ({ page }) => {
    await page.goto(DATES);
    await open(page);
    await enterDates(page, ['1', '9', '2026'], ['30', '11', '2026']);
    await apply(page);

    expect(sorted(last(requests))).toEqual(expect.arrayContaining(['date=specific', 'date-start-day=1', 'date-start-month=9', 'date-start-year=2026', 'date-end-day=30', 'date-end-month=11', 'date-end-year=2026']));
    await expect(chips(page)).toHaveText(['1 September 2026 to 30 November 2026']);
  });

  test('My applied filters are already chosen when I open the filters again', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&date=3m#test-filter`);
    await open(page);
    await expect(page.getByLabel('ECG')).toBeChecked();
    await expect(page.getByLabel('Last 3 months')).toBeChecked();
    await expect(page.getByLabel('Haematology')).not.toBeChecked();
  });

  test('Applying twice with no change has no further effect', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg#test-filter`);
    await open(page);
    await apply(page);
    expect(sorted(last(requests))).toEqual(['date=all', 'search=', 'status=', 'test-set=ecg']);
    await expect(chips(page)).toHaveText(['ECG']);
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 1 filter applied$/);
  });
});

test.describe('Rule: Only filters that narrow the results are shown as applied', () => {
  test('A no-filter choice is not shown as applied', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?date=3m&status=final`);
    await open(page);
    await page.getByLabel('All', { exact: true }).check();
    await page.getByLabel('Status').selectOption({ label: 'Any status' });
    await apply(page);
    await expect(chips(page)).toHaveCount(0);
    await expect(toggle(page)).toHaveAccessibleName('Filters');
  });

  test('With nothing applied there is nothing to remove', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await expect(page.locator(`${ROOT} .nhsw-filter__chips`)).toHaveCount(0);
    await expect(toggle(page)).toHaveAccessibleName('Filters');
    await expect(toggle(page)).toHaveText('Filters');
  });

  // QA-2 (agreed fix): a no-filter radio has a value of its own ("all"), which the service treats as
  // no filter, so the browser never sends "on". The shared radios macro is unchanged.
  test('"All" on the documented example sends its own value "all", never "on", so a service can treat it as no filter', async ({ page }) => {
    await page.goto('/examples/filter-default.html');
    await open(page);
    await page.getByLabel('All', { exact: true }).check();
    await Promise.all([page.waitForURL(/date=/), applyButton(page).click()]);
    expect(new URL(page.url()).searchParams.get('date')).toBe('all');
  });

  test('"All" sent as "all" is not shown as applied by a service that treats it as no filter', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?date=all&status=`);
    await expect(chips(page)).toHaveCount(0);
    await expect(toggle(page)).toHaveAccessibleName('Filters');
    await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
  });
});

test.describe('Rule: The way to clear filters is always shown, and is unavailable when nothing is applied', () => {
  test('With nothing applied the way to clear filters is shown but unavailable', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const link = page.getByRole('link', { name: 'Clear filters' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('aria-disabled', 'true');
    await expect(link).not.toHaveAttribute('href', /.*/);
    await expect(link).toBeDisabled();
    expect(await link.evaluate((el) => getComputedStyle(el).cursor)).toBe('default');
  });

  test('Trying to clear with nothing applied does nothing', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const address = page.url();
    await clear(page).click({ force: true });
    await clear(page).tap({ force: true }).catch(() => {});
    await frames(page);
    expect(requests).toHaveLength(1);
    expect(page.url()).toBe(address);
    await expect(page.locator('.nhsw-error-summary, .nhsw-error-message')).toHaveCount(0);
  });

  test('The unavailable Clear filters is never reached with Tab', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await toggle(page).focus();
    await open(page);
    const reached = [];
    for (let i = 0; i < 15; i += 1) {
      await page.keyboard.press('Tab');
      reached.push(await page.evaluate(() => document.activeElement.className));
    }
    expect(reached.join(' ')).not.toContain('nhsw-filter__clear');
  });

  test('The way to clear filters becomes available once a filter is applied', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('ECG').check();
    await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
    await apply(page);
    await expect(clear(page)).not.toHaveAttribute('aria-disabled', /.*/);
    await expect(clear(page)).toHaveAttribute('href', `${TEST_RESULTS}#test-filter`);
  });

  test('With the filters open and nothing applied the way to clear is still unavailable', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await expect(clear(page)).toBeVisible();
    await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(clear(page)).not.toHaveAttribute('href', /.*/);
  });

  test('A screen reader tells me clearing is unavailable when nothing is applied', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const link = page.getByRole('link', { name: 'Clear filters' });
    await expect(link).toHaveAccessibleDescription('No filters to clear');
    await expect(link).toBeDisabled();
  });

  test('An empty search is not an applied filter', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('Search test results').fill('   ');
    await page.getByLabel('Radiology').check();
    await apply(page);
    await expect(chips(page)).toHaveText(['Radiology']);
  });
});

test.describe('Rule: Every applied filter is always visible', () => {
  test('Applied filters are visible with the filters closed', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology&date=3m`);
    await expect(panel(page)).toBeHidden();
    await expect(chips(page)).toHaveText(['ECG', 'Haematology', 'Last 3 months']);
    for (const text of ['ECG', 'Haematology', 'Last 3 months']) await expect(chip(page, text)).toBeVisible();
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 3 filters applied$/);
  });

  test('Applied filters stay visible while the filters are open', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology`);
    await open(page);
    await expect(chip(page, 'ECG')).toBeVisible();
    await expect(chip(page, 'Haematology')).toBeVisible();
  });

  test.describe('at 320 pixels wide', () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test('Many applied filters are all visible, in full, with no sideways scroll ("Every applied filter is shown in full at 320 pixels wide")', async ({ page }) => {
      await page.goto(`${TEST_RESULTS}?search=full+blood+count&test-set=biochemistry&test-set=ecg&test-set=haematology&test-set=microbiology&test-set=radiology&status=final&date=12m`);
      await expect(chips(page)).toHaveCount(8);
      for (const box of await page.locator(`${ROOT} .nhsw-filter__chip`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(320);
      }
      const clipped = await chips(page).evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1 || getComputedStyle(el).textOverflow === 'ellipsis').length);
      expect(clipped).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });

    test('A very long search term wraps inside its chip', async ({ page }) => {
      const term = 'erythrocyte sedimentation rate and C-reactive protein and antistreptolysin';
      await page.goto(`${TEST_RESULTS}?search=${encodeURIComponent(term)}`);
      await expect(chips(page)).toHaveText([`Search: ${term}`]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      const box = await page.locator(`${ROOT} .nhsw-filter__chip`).boundingBox();
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.height).toBeGreaterThan(40);
    });

    test('Usable at 400% zoom and on a small screen', async ({ page }) => {
      await page.goto(`${TEST_RESULTS}?search=potassium&test-set=ecg&test-set=haematology&date=3m`);
      await open(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      const outside = await page.locator(`${ROOT} .nhsw-filter__chip, ${ROOT} label, ${ROOT} legend, ${ROOT} input, ${ROOT} select, ${ROOT} button`).evaluateAll((els) => els
        .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < 0 || r.right > 320.5); })
        .map((el) => el.outerHTML.slice(0, 80)));
      expect(outside).toEqual([]);
    });
  });

  test('A custom date range is shown without ambiguity (fixture with specific dates turned on)', async ({ page }) => {
    await page.goto(`${DATES}?date=specific&date-start-day=4&date-start-month=3&date-start-year=2026&date-end-day=3&date-end-month=4&date-end-year=2026`);
    await expect(chips(page)).toHaveText(['4 March 2026 to 3 April 2026']);
  });
});

test.describe('Rule: I can remove one filter or all filters straight away', () => {
  test('Remove one filter', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology&date=3m#test-filter`);
    await follow(page, chip(page, 'Haematology'));
    expect(sorted(last(requests))).toEqual(['date=3m', 'test-set=ecg']);
    await expect(chips(page)).toHaveText(['ECG', 'Last 3 months']);
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 2 filters applied$/);
  });

  test('Focus is on the toggle after removing a filter, and the browser does not take it away', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology#test-filter`);
    await follow(page, chip(page, 'Haematology'));
    await expect(toggle(page)).toBeFocused();
    await expect(toggle(page)).toHaveAccessibleName(/^Filters, 1 filter applied$/);
    await expect(page.locator(ROOT)).not.toHaveAttribute('tabindex', /.*/);
    await frames(page);
    await page.waitForTimeout(0);
    await expect(toggle(page)).toBeFocused();
  });

  test('Remove the search term', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?search=potassium&test-set=biochemistry`);
    await follow(page, page.getByRole('link', { name: 'Remove search: potassium' }));
    expect(sorted(last(requests))).toEqual(['test-set=biochemistry']);
    await open(page);
    await expect(page.getByLabel('Search test results')).toHaveValue('');
  });

  test('Clear all filters', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology&date=3m`);
    await follow(page, page.getByRole('link', { name: 'Clear filters' }));
    expect(sorted(last(requests))).toEqual([]);
    await expect(chips(page)).toHaveCount(0);
    await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(toggle(page)).toBeFocused();
  });

  test('Removing the last filter leaves nothing to clear', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg`);
    await follow(page, chip(page, 'ECG'));
    await expect(chips(page)).toHaveCount(0);
    await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(clear(page)).toBeVisible();
  });

  test('Clearing again has no further effect', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg`);
    await follow(page, page.getByRole('link', { name: 'Clear filters' }));
    const count = requests.length;
    await clear(page).click({ force: true });
    await frames(page);
    expect(requests).toHaveLength(count);
    await expect(chips(page)).toHaveCount(0);
    await expect(page.locator('.nhsw-error-summary')).toHaveCount(0);
  });

  test('Clearing again from an earlier page has no further effect', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg`);
    await follow(page, page.getByRole('link', { name: 'Clear filters' }));
    await page.goBack();
    await expect(chips(page)).toHaveText(['ECG']);
    await follow(page, page.getByRole('link', { name: 'Clear filters' }));
    await expect(chips(page)).toHaveCount(0);
    await expect(page.locator('.nhsw-error-summary')).toHaveCount(0);
  });
});

test.describe('Rule: Changes I do not apply are discarded', () => {
  test('Closing the filters without applying discards my changes', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg`);
    await open(page);
    await page.getByLabel('Haematology').check();
    await toggle(page).click();
    await expect(panel(page)).toBeHidden();
    await expect(chips(page)).toHaveText(['ECG']);
    await open(page);
    await expect(page.getByLabel('Haematology')).not.toBeChecked();
    await expect(page.getByLabel('ECG')).toBeChecked();
    expect(requests).toHaveLength(1);
  });

  test('Leaving the page without applying discards my changes', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('Microbiology').check();
    await page.getByRole('link', { name: 'Another page' }).click();
    await page.goBack();
    await expect(chips(page)).toHaveCount(0);
    expect(requests.every(({ query }) => !query.getAll('test-set').includes('microbiology'))).toBe(true);
  });

  test('Removing a filter discards other changes I had not applied', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology`);
    await open(page);
    await page.getByLabel('Radiology').check();
    await follow(page, chip(page, 'Haematology'));
    expect(sorted(last(requests))).toEqual(['test-set=ecg']);
    await expect(chips(page)).toHaveText(['ECG']);
  });
});

test.describe('Rule: The filters start closed unless the service chooses otherwise', () => {
  test('The filters start closed', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await expect(panel(page)).toBeHidden();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await open(page);
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  });

  test('A service can start with the filters open', async ({ page }) => {
    await page.goto('/service/ward-patients');
    await expect(panel(page)).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(panel(page).locator('legend, label.nhsw-label:not(.nhsw-checkboxes__label)')).toHaveText(['Ward', 'Consultant']);
    await toggle(page).click();
    await expect(panel(page)).toBeHidden();
  });

  test('A service that starts open is open again after applying', async ({ page }) => {
    await page.goto('/service/ward-patients');
    await page.getByLabel('Ward 1').check();
    await apply(page);
    await expect(panel(page)).toBeVisible();
    await expect(chips(page)).toHaveText(['Ward 1']);
  });
});

test.describe('Rule: A custom date range must be valid before anything is applied (fixture with specific dates turned on)', () => {
  for (const [from, to, problem, field] of [
    [['31', '2', '2026'], ['30', '11', '2026'], 'Start date must be a real date', 'date-start-day'],
    [['1', '9', '2026'], ['31', '9', '2026'], 'End date must be a real date', 'date-end-day'],
    [['30', '11', '2026'], ['1', '9', '2026'], 'End date must be the same as or after the start date', 'date-end-day'],
  ]) {
    test(`An invalid date range applies nothing: ${from.join(' ')} to ${to.join(' ')}`, async ({ page }) => {
      await page.goto(`${DATES}?test-set=ecg#test-filter`);
      await open(page);
      await enterDates(page, from, to);
      await apply(page);

      const summary = page.locator('.nhsw-error-summary');
      await expect(summary).toContainText('There is a problem');
      await expect(summary.getByRole('link', { name: problem })).toHaveAttribute('href', `#${field}`);
      await expect(summary).toBeFocused();
      await expect(summary).toBeInViewport();
      await expect(page.locator(`#${field}`).locator('xpath=ancestor::div[contains(@class,"nhsw-form-group")][1]')).toContainText(problem);
      await expect(page).toHaveTitle(/^Error: /);
      await expect(panel(page)).toBeVisible();
      await expect(page.getByLabel('ECG')).toBeChecked();
      await expect(page.getByLabel('Choose specific dates')).toBeChecked();
      await expect(page.locator('#date-start-day')).toHaveValue(from[0]);
      await expect(page.locator('#date-end-year')).toHaveValue(to[2]);
      await expect(chips(page)).toHaveText(['ECG']);
      await expect(page.locator('#results')).toHaveText('ECG');
    });
  }

  test('Correct the date range and apply', async ({ page }) => {
    await page.goto(`${DATES}?test-set=ecg`);
    await open(page);
    await enterDates(page, ['30', '11', '2026'], ['1', '9', '2026']);
    await apply(page);
    await enterDates(page, ['1', '9', '2026'], ['30', '11', '2026']);
    await apply(page);
    await expect(page.locator('.nhsw-error-summary, .nhsw-error-message')).toHaveCount(0);
    await expect(chips(page)).toHaveText(['ECG', '1 September 2026 to 30 November 2026']);
  });

  test('A screen reader tells me about a date problem: the summary link goes to the dates', async ({ page }) => {
    await page.goto(DATES);
    await open(page);
    await enterDates(page, ['30', '11', '2026'], ['1', '9', '2026']);
    await apply(page);
    await expect(page.locator('.nhsw-error-summary')).toBeFocused();
    await page.locator('.nhsw-error-summary a').click();
    await expect(page.locator('#date-end-day')).toBeFocused();
    await expect(page.locator('#date-end-day')).toHaveAttribute('aria-invalid', 'true');
  });

  test('Removing a filter after a date problem uses the filters that were applied', async ({ page }) => {
    await page.goto(`${DATES}?test-set=ecg&test-set=haematology`);
    await open(page);
    await enterDates(page, ['30', '11', '2026'], ['1', '9', '2026']);
    await apply(page);
    await follow(page, chip(page, 'Haematology'));
    await expect(chips(page)).toHaveText(['ECG']);
    await expect(page.locator('.nhsw-error-summary')).toHaveCount(0);
  });

  test('Presets and specific dates are one radio group, and the dates show only when chosen', async ({ page }) => {
    await page.goto(DATES);
    await open(page);
    const group = page.getByRole('group', { name: 'Date range' });
    await expect(group.locator('.nhsw-radios__label')).toHaveText(['All', 'Last 3 months', 'Last 6 months', 'Last 9 months', 'Last 12 months', 'Choose specific dates']);
    await expect(page.locator('#date-start-day')).toBeHidden();
    await page.getByLabel('Choose specific dates').check();
    await expect(page.locator('#date-start-day')).toBeVisible();
    await page.getByLabel('Last 3 months').check();
    await expect(page.locator('#date-start-day')).toBeHidden();
  });

  test('Filter dates don\'t ask for a date of birth', async ({ page }) => {
    await page.goto(DATES);
    await open(page);
    await page.getByLabel('Choose specific dates').check();
    const values = await page.locator('.nhsw-date-input__input').evaluateAll((els) => els.map((el) => el.getAttribute('autocomplete')));
    expect(values).toEqual(['off', 'off', 'off', 'off', 'off', 'off']);
  });
});

test.describe('Rule: Any service can use it with its own groups and wording', () => {
  test('A service uses its own groups, options and wording', async ({ page }) => {
    await page.goto('/service/ward-patients');
    await expect(page.getByLabel('Ward 1')).toBeVisible();
    await expect(page.getByLabel('Ward 2')).toBeVisible();
    await expect(page.getByLabel('Consultant')).toBeVisible();
    await expect(panel(page)).not.toContainText(/Test set|Status|Date range/);
  });

  test('A service uses only some group types', async ({ page }) => {
    await page.goto('/service/my-appointments');
    await open(page);
    await expect(panel(page).locator('fieldset')).toHaveCount(1);
    await expect(panel(page).getByRole('group', { name: 'Date range' })).toBeVisible();
    await expect(panel(page).locator('input[type="text"], input[type="search"], select')).toHaveCount(0);
    await expect(panel(page).getByRole('button')).toHaveText(['Apply filters']);
  });
});

test.describe('Rule: It still works without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('Without JavaScript I can open and apply the filters', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await expect(page.getByRole('button', { name: /Filters/ })).toHaveCount(0);
    await expect(page.locator(`${ROOT} .nhsw-filter__title`)).toBeVisible();
    await expect(panel(page)).toBeVisible();
    await page.getByLabel('ECG').check();
    await Promise.all([page.waitForURL(/test-set=ecg/), applyButton(page).click()]);
    expect(last(requests).getAll('test-set')).toEqual(['ecg']);
    await expect(chips(page)).toHaveText(['ECG']);
  });

  test('Without JavaScript I can remove one filter or clear them all', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology`);
    await Promise.all([page.waitForURL(/#test-filter$/), chip(page, 'Haematology').click()]);
    await expect(chips(page)).toHaveText(['ECG']);
    await Promise.all([page.waitForURL(/#test-filter$/), page.getByRole('link', { name: 'Clear filters' }).click()]);
    await expect(chips(page)).toHaveCount(0);
    await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
  });

  test('Without JavaScript an invalid date range applies nothing', async ({ page }) => {
    await page.goto(DATES);
    await enterDates(page, ['30', '11', '2026'], ['1', '9', '2026']);
    await Promise.all([page.waitForURL(/date=specific/), applyButton(page).click()]);
    await expect(page.locator('.nhsw-error-summary')).toContainText('End date must be the same as or after the start date');
    await expect(chips(page)).toHaveCount(0);
  });
});

test.describe('Rule: I can use it in Welsh', () => {
  const ENGLISH = ['Filters', 'filter applied', 'filters applied', 'Applied filters', 'Remove filter', 'Clear filters', 'No filters to clear', 'Apply filters', 'Day', 'Month', 'Year', 'Error'];
  const englishIn = (text) => ENGLISH.filter((word) => new RegExp(`(^|[^\\]\\w])${word}\\b`).test(text.replace(/\[CY\] [^,.\n]*/g, '')));

  test('Everything I see and hear is in Welsh', async ({ page }) => {
    await page.goto('/service/cy/test-results?test-set=ecg&date=3m');
    await open(page);
    await expect(toggle(page)).toHaveAccessibleName(/^\[CY\] Hidlwyr, \[CY\] 2 two$/);
    await expect(page.locator(`${ROOT} ul.nhsw-filter__chips`)).toHaveAccessibleName('[CY] Hidlwyr wedi eu defnyddio');
    await expect(page.getByRole('link', { name: '[CY] Tynnu hidlydd: [CY] ECG' })).toBeVisible();
    await expect(page.getByRole('link', { name: '[CY] Clirio hidlwyr' })).toBeVisible();
    await expect(page.getByRole('button', { name: '[CY] Defnyddio hidlwyr' })).toBeVisible();
    const text = await page.locator(ROOT).evaluate((el) => el.textContent);
    expect(englishIn(text)).toEqual([]);
  });

  test('The unavailable way to clear filters is in Welsh', async ({ page }) => {
    await page.goto('/service/cy/test-results');
    const link = page.getByRole('link', { name: '[CY] Clirio hidlwyr' });
    await expect(link).toHaveAttribute('aria-disabled', 'true');
    await expect(link).toHaveAccessibleDescription('[CY] Dim hidlwyr i\'w clirio');
    expect(englishIn(await page.locator(ROOT).evaluate((el) => el.textContent))).toEqual([]);
  });

  test('Date problems and applied dates are in Welsh (fixture with specific dates turned on)', async ({ page }) => {
    await page.goto('/service/cy/test-results-dates');
    await open(page);
    await page.getByLabel('[CY] Choose specific dates').check();
    for (const [which, [d, m, y]] of [['start', ['30', '11', '2026']], ['end', ['1', '9', '2026']]]) {
      await page.locator(`#date-${which}-day`).fill(d);
      await page.locator(`#date-${which}-month`).fill(m);
      await page.locator(`#date-${which}-year`).fill(y);
    }
    await apply(page);
    await expect(page.locator('.nhsw-error-summary')).toContainText('[CY] End date must be the same as or after the start date');
    expect(englishIn(await page.locator(ROOT).evaluate((el) => el.textContent))).toEqual([]);

    await page.locator('#date-start-day').fill('1');
    await page.locator('#date-start-month').fill('9');
    await page.locator('#date-end-day').fill('30');
    await page.locator('#date-end-month').fill('11');
    await apply(page);
    await expect(chips(page)).toHaveText(['1 [CY] September 2026 [CY] to 30 [CY] November 2026']);
  });
});

test.describe('Rule: Everyone can use it, whatever device or assistive technology they use', () => {
  test('Filter using only a keyboard, with focus always visible', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const focusVisible = () => page.evaluate(() => {
      const el = document.activeElement;
      const s = getComputedStyle(el);
      return s.backgroundColor === 'rgb(255, 235, 59)' || s.boxShadow !== 'none' || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0);
    });
    await toggle(page).focus();
    expect(await focusVisible()).toBe(true);
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Search test results')).toBeFocused();
    await page.keyboard.type('potassium');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('ECG')).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Status')).toBeFocused();
    expect(await focusVisible()).toBe(true);
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('All', { exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByLabel('Last 3 months')).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(applyButton(page)).toBeFocused();
    expect(await focusVisible()).toBe(true);
    await Promise.all([page.waitForURL(/#test-filter$/), page.keyboard.press('Enter')]);
    await expect(chips(page)).toHaveText(['Search: potassium', 'ECG', 'Last 3 months']);
    await expect(toggle(page)).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator(`${ROOT} .nhsw-filter__chip`).first()).toBeFocused();
    expect(await focusVisible()).toBe(true);
    await Promise.all([page.waitForURL(/#test-filter$/), page.keyboard.press('Enter')]);
    await expect(chips(page)).toHaveText(['ECG', 'Last 3 months']);

    await toggle(page).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(clear(page)).toBeFocused();
    expect(await focusVisible()).toBe(true);
    await Promise.all([page.waitForURL(/#test-filter$/), page.keyboard.press('Enter')]);
    await expect(chips(page)).toHaveCount(0);
  });

  test('Focus order is toggle, chips, Clear filters, then the panel\'s fields and Apply filters', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&date=3m`);
    await open(page);
    const order = [];
    for (let i = 0; i < 6; i += 1) {
      order.push(await page.evaluate(() => {
        const el = document.activeElement;
        return el.id || el.className.split(' ')[0] || el.tagName;
      }));
      await page.keyboard.press('Tab');
    }
    expect(order).toEqual(['test-filter-toggle', 'nhsw-filter__chip', 'nhsw-filter__chip', 'nhsw-link', 'search', 'test-set-1']);
  });

  test('Hidden parts really are hidden: no field in a closed panel is reached with Tab', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await expect(panel(page)).toBeHidden();
    await toggle(page).focus();
    for (let i = 0; i < 5; i += 1) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('#test-filter-panel'))).toBe(false);
    }
  });

  test('A screen reader tells me whether the filters are open', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await expect(toggle(page)).toHaveAttribute('aria-controls', 'test-filter-panel');
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('Opening and closing the filters does not change the page title, address or history', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const before = { url: page.url(), title: await page.title(), history: await page.evaluate(() => history.length) };
    await toggle(page).click();
    await toggle(page).click();
    expect({ url: page.url(), title: await page.title(), history: await page.evaluate(() => history.length) }).toEqual(before);
  });

  test('A screen reader tells me how many filters are applied, as "Filters, 3 filters applied"', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology&date=3m`);
    await expect(toggle(page)).toHaveAccessibleName('Filters, 3 filters applied');
  });

  test('Each remove control says what it removes, in a list named "Applied filters" read once', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?search=potassium&test-set=ecg`);
    const list = page.getByRole('list', { name: 'Applied filters' });
    await expect(list.getByRole('link')).toHaveCount(2);
    await expect(list.getByRole('link', { name: 'Remove filter: ECG' })).toHaveAttribute('href', /#test-filter$/);
    await expect(list.getByRole('link', { name: 'Remove search: potassium' })).toHaveAttribute('href', /#test-filter$/);
    const tree = await page.locator(ROOT).ariaSnapshot();
    expect(tree).not.toMatch(/paragraph: Applied filters/);
    expect(tree).not.toMatch(/text: Applied filters/);
    await expect(page.locator(`${ROOT} .nhsw-tag`)).toHaveCount(0);
  });

  test('Every group and field has a visible name', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    for (const name of ['Search test results', 'Status']) {
      await expect(page.getByLabel(name, { exact: true })).toBeVisible();
      await expect(page.getByLabel(name, { exact: true })).not.toHaveAttribute('placeholder', /.*/);
    }
    for (const name of ['Test set', 'Date range']) await expect(page.getByRole('group', { name })).toBeVisible();
  });

  test('Controls are big enough to use', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg`);
    await open(page);
    for (const locator of [toggle(page), page.locator(`${ROOT} .nhsw-filter__chip`), clear(page)]) {
      const box = await locator.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(40);
      expect(box.width).toBeGreaterThanOrEqual(24);
    }
    const apply = await applyButton(page).boundingBox();
    expect(apply.width).toBeGreaterThanOrEqual(24);
    expect(apply.height).toBeGreaterThanOrEqual(24);
  });

  test('Text and controls are readable (axe colour contrast and the chip border)', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg`);
    await open(page);
    const results = await new AxeBuilder({ page }).include(ROOT).withRules(['color-contrast']).analyze();
    expect(results.violations).toEqual([]);
    const border = await page.locator(`${ROOT} .nhsw-filter__chip`).evaluate((el) => getComputedStyle(el).borderTopColor);
    expect(border).toBe('rgb(76, 98, 114)');
  });
});

test.describe('Design checks (ui-spec section 5)', () => {
  test('The toggle is a disclosure button that names the count', async ({ page }) => {
    await page.goto(`${TEST_RESULTS}?test-set=ecg&test-set=haematology&date=3m`);
    const address = page.url();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle(page)).toHaveAccessibleName('Filters, 3 filters applied');
    // What is on screen is "Filters (3)", and none of it is read as well as the name.
    const shown = await toggle(page).evaluate((button) => {
      const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      const parts = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getBoundingClientRect();
        // Text inside a 1px clipped box (visually hidden) is not on screen, whatever its glyphs measure.
        let clipped = false;
        for (let el = node.parentElement; el && el !== button.parentElement; el = el.parentElement) {
          const r = el.getBoundingClientRect();
          if (r.width <= 1 || r.height <= 1) clipped = true;
        }
        if (!clipped && box.width > 2 && box.height > 2 && node.textContent.trim()) parts.push({ text: node.textContent, hidden: !!node.parentElement.closest('[aria-hidden="true"]') });
      }
      return parts;
    });
    expect(shown.map((p) => p.text).join('').replace(/\s+/g, ' ').trim()).toBe('Filters (3)');
    expect(shown.every((p) => p.hidden)).toBe(true);
    await toggle(page).click();
    await expect(panel(page)).toBeVisible();
    expect(page.url()).toBe(address);
  });

  for (const width of [375, 1280]) {
    test.describe(`at ${width} pixels wide`, () => {
      test.use({ viewport: { width, height: 900 } });

      test('Clear filters looks the same whether or not it can be used', async ({ page }) => {
        const look = () => clear(page).evaluate((el) => {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return { color: s.color, line: s.textDecorationLine, weight: s.fontWeight, size: s.fontSize, height: r.height, right: Math.round(r.right) };
        });
        await page.goto(TEST_RESULTS);
        const unavailable = await look();
        await page.goto(`${TEST_RESULTS}?test-set=ecg`);
        const available = await look();
        expect(unavailable).toMatchObject({ color: 'rgb(0, 90, 168)', line: 'underline', weight: '700' });
        expect(unavailable.height).toBeGreaterThanOrEqual(40);
        expect(available).toMatchObject({ color: 'rgb(0, 90, 168)', line: 'underline', weight: '700' });
        expect(unavailable.size).toBe(available.size);
        if (width >= 769) expect(unavailable.right).toBe(available.right);
      });

      test('The toggle is dark, bold and underlined, with a dark icon', async ({ page }) => {
        await page.goto(`${TEST_RESULTS}?test-set=ecg`);
        const style = await toggle(page).evaluate((el) => {
          const s = getComputedStyle(el);
          return { color: s.color, weight: s.fontWeight, line: s.textDecorationLine, icon: getComputedStyle(el.querySelector('svg')).color };
        });
        expect(style).toEqual({ color: 'rgb(33, 43, 50)', weight: '700', line: 'underline', icon: 'rgb(33, 43, 50)' });
      });

      test('The bar has 16 pixels of padding above and below', async ({ page }) => {
        await page.goto(TEST_RESULTS);
        const padding = await page.locator(`${ROOT} .nhsw-filter__bar`).evaluate((el) => {
          const s = getComputedStyle(el);
          return [s.paddingTop, s.paddingBottom, s.paddingLeft, s.paddingRight];
        });
        const side = width < 641 ? '16px' : '24px';
        expect(padding).toEqual(['16px', '16px', side, side]);
      });

      test('A group\'s hint is 4 pixels below its legend', async ({ page }) => {
        for (const [url, legend] of [[TEST_RESULTS, 'Test set'], ['/service/ward-patients', 'Ward']]) {
          await page.goto(url);
          if (!(await panel(page).isVisible())) await open(page);
          const gap = await page.getByRole('group', { name: legend }).evaluate((fieldset) => {
            const l = fieldset.querySelector('legend').getBoundingClientRect();
            const h = fieldset.querySelector('.nhsw-hint').getBoundingClientRect();
            return Math.round(h.top - l.bottom);
          });
          expect(gap, `${legend} on ${url}`).toBe(4);
        }
      });

      test('The status select is the design system\'s own select, at its natural width', async ({ page }) => {
        await page.goto(TEST_RESULTS);
        await open(page);
        const select = page.getByLabel('Status');
        await expect(select).toHaveAttribute('class', 'nhsw-select');
        const style = await select.evaluate((el) => {
          const s = getComputedStyle(el);
          return { height: el.getBoundingClientRect().height, border: `${s.borderTopWidth} ${s.borderTopColor}`, width: el.getBoundingClientRect().width, column: el.closest('.nhsw-filter__column').getBoundingClientRect().width };
        });
        expect(Math.round(style.height)).toBe(44);
        expect(style.border).toBe('2px rgb(76, 98, 114)');
        if (width >= 769) expect(style.width).toBeLessThan(style.column);
      });
    });
  }

  test.describe('chip hover', () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('A chip turns dark blue on hover, and focus still looks different', async ({ page }) => {
      await page.goto(`${TEST_RESULTS}?test-set=ecg`);
      const ecg = page.locator(`${ROOT} .nhsw-filter__chip`);
      const look = () => ecg.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          background: s.backgroundColor,
          border: `${s.borderTopWidth} ${s.borderTopColor}`,
          color: s.color,
          icon: getComputedStyle(el.querySelector('svg')).color,
          line: getComputedStyle(el.querySelector('.nhsw-filter__chip-text')).textDecorationLine,
        };
      });
      await ecg.hover();
      expect(await look()).toEqual({ background: 'rgb(27, 54, 93)', border: '1px rgb(76, 98, 114)', color: 'rgb(255, 255, 255)', icon: 'rgb(255, 255, 255)', line: 'underline' });
      await ecg.focus();
      const focused = await look();
      expect(focused.background).toBe('rgb(255, 235, 59)');
      expect(focused.color).toBe('rgb(33, 43, 50)');
    });
  });

  test.describe('forced colours', () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('Focus is visible on every bar control in high contrast mode', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await page.goto(`${TEST_RESULTS}?test-set=ecg`);
      await open(page);
      for (const locator of [toggle(page), page.locator(`${ROOT} .nhsw-filter__chip`), clear(page), applyButton(page)]) {
        await locator.focus();
        const outline = await locator.evaluate((el) => { const s = getComputedStyle(el); return `${s.outlineStyle} ${s.outlineWidth}`; });
        expect(outline).toBe('solid 3px');
      }
    });

    test('The unavailable Clear filters uses the system\'s disabled colour', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await page.goto(TEST_RESULTS);
      const colour = await clear(page).evaluate((el) => getComputedStyle(el).color);
      const grayText = await page.evaluate(() => { const s = document.createElement('span'); s.style.color = 'GrayText'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; });
      expect(colour).toBe(grayText);
    });
  });

  test('The example pages don\'t offer specific dates', async ({ page }) => {
    await page.goto('/examples/filter-default.html');
    await open(page);
    await expect(page.getByRole('group', { name: 'Date range' }).locator('.nhsw-radios__label')).toHaveText(['All', 'Last 3 months', 'Last 6 months', 'Last 9 months', 'Last 12 months']);
    await expect(page.locator('.nhsw-date-input')).toHaveCount(0);
  });
});

test.describe('Journey checks (journey.md section 8)', () => {
  test('Applying filters keeps me on the same page with the filters in the address', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    const title = await page.title();
    await open(page);
    await page.getByLabel('ECG').check();
    await apply(page);
    expect(new URL(page.url()).pathname).toBe(TEST_RESULTS);
    expect(await page.title()).toBe(title);
    expect(new URL(page.url()).searchParams.getAll('test-set')).toEqual(['ecg']);
  });

  test('Going back in the browser returns to my previous filters', async ({ page }) => {
    await page.goto(TEST_RESULTS);
    await open(page);
    await page.getByLabel('ECG').check();
    await apply(page);
    await open(page);
    await page.getByLabel('Haematology').check();
    await apply(page);
    await expect(chips(page)).toHaveText(['ECG', 'Haematology']);
    await page.goBack();
    await expect(chips(page)).toHaveText(['ECG']);
  });

  test('After a date problem my other choices are kept', async ({ page }) => {
    await page.goto(DATES);
    await open(page);
    await page.getByLabel('Haematology').check();
    await enterDates(page, ['30', '11', '2026'], ['1', '9', '2026']);
    await apply(page);
    await expect(page.getByLabel('Haematology')).toBeChecked();
    await expect(page.locator('#date-start-day')).toHaveValue('30');
    await expect(page.locator('#date-end-month')).toHaveValue('9');
  });
});

test.describe('Accessibility scan with WCAG 2.2 AA rules, including target size', () => {
  const STATES = [
    ['nothing applied, closed', TEST_RESULTS, false],
    ['nothing applied, open', TEST_RESULTS, true],
    ['applied, closed', `${TEST_RESULTS}?test-set=ecg&test-set=haematology&date=3m`, false],
    ['applied, open', `${TEST_RESULTS}?search=potassium&test-set=ecg&date=3m`, true],
    ['many applied', `${TEST_RESULTS}?search=full+blood+count&test-set=biochemistry&test-set=ecg&test-set=haematology&test-set=microbiology&test-set=radiology&status=final&date=12m`, true],
    ['date error', `${DATES}?date=specific&date-start-day=30&date-start-month=11&date-start-year=2026&date-end-day=1&date-end-month=9&date-end-year=2026`, false],
    ['own groups, open', '/service/ward-patients?ward=ward-1', false],
    ['one group', '/service/my-appointments', true],
    ['Welsh', '/service/cy/test-results?test-set=ecg', true],
  ];
  for (const [name, url, opened] of STATES) {
    test(`the filter has no violations: ${name}`, async ({ page }) => {
      await page.goto(url);
      if (opened) await open(page);
      const results = await new AxeBuilder({ page }).include(ROOT).withTags(WCAG).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }

  for (const path of ['/examples/filter-default.html', '/examples/filter-nothing-applied.html', '/examples/filter-many-applied.html', '/examples/filter-start-open.html', '/examples/filter-one-group.html', '/components/filter.html', '/examples/date-input-not-date-of-birth.html']) {
    test(`${path} has no violations`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
});
