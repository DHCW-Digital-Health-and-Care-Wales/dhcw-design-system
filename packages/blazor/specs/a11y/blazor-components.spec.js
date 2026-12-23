const { test, expect } = require('@playwright/test');
const { expectNoViolations, ready } = require('./helpers');

// Components whose behaviour needs a real browser, because they use the design system's own
// scripts alongside Blazor. Each is checked with axe-core again once it's open or changed.

const status = (page, index = 0) => page.locator('main p[role=status]').nth(index);

let scriptErrors;

test.beforeEach(({ page }) => {
  scriptErrors = [];
  page.on('pageerror', (error) => scriptErrors.push(error.message));
});

test.afterEach(() => expect(scriptErrors).toEqual([]));

async function chooseDay(page, day) {
  const calendar = page.getByRole('dialog');
  await calendar.getByRole('button', { name: day, exact: true }).click();
  await calendar.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(calendar).toBeHidden();
}

async function open(page, path) {
  await page.goto(path);
  await ready(page);
}

test('the skip link moves focus to the main content and stays on the page', async ({ page }) => {
  await open(page, '/tag');
  await page.locator('.nhsw-skip-link').focus();
  await page.keyboard.press('Enter');

  await expect(page.locator('main')).toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/tag');
});

test('pressing Enter submits an example and shows the design system\'s error', async ({ page }) => {
  await open(page, '/text-input');
  const submit = async (label, answer) => {
    await page.getByLabel(label).fill(answer);
    await page.getByLabel(label).press('Enter');
  };

  await submit('What is your full name?', '');
  await expect(page.locator('#required-name-error')).toHaveText('Error: Enter your full name');

  // The box is type="email", so without novalidate on the form the browser would show its own message instead.
  await submit('Email address', 'this is a test');
  await expect(page.locator('#email-error')).toHaveText('Error: Enter an email address in the correct format, like name@example.com');
  await submit('Email address', 'name@example.com');
  await expect(page.locator('#email-error')).toHaveCount(0);

  await submit('Weight in kilograms', 'heavy');
  await expect(page.locator('#weight-error')).toHaveText('Error: Weight in kilograms must be a number, like 72.5');
  for (const answer of ['22', '72.5kg', '72.5 KG']) {
    await submit('Weight in kilograms', answer);
    await expect(page.getByText(`No errors. The value is "${answer}".`)).toBeVisible();
  }

  await expect(page).toHaveURL(/\/text-input$/);
  await expectNoViolations(page);
});

test('on a phone, every page has a link back to the list of components', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, '/tag');
  await expect(page.locator('.nhsw-side-nav')).toBeHidden();
  await page.getByRole('link', { name: 'Back to Components' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'All components' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to Components' })).toHaveCount(0);
  await expect(page.locator('main').getByRole('link', { name: 'Tag', exact: true })).toBeVisible();
});

test('radios ask a follow-up question only when its option is chosen', async ({ page }) => {
  await open(page, '/radios');
  const email = page.getByLabel('Email address');
  await expect(email).toBeHidden();

  await page.getByLabel('Email', { exact: true }).check();
  await expect(email).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expectNoViolations(page);
  await page.getByRole('link', { name: 'Enter your email address' }).click();
  await expect(email).toBeFocused();

  await page.getByLabel('Post').check();
  await expect(email).toBeHidden();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toHaveText('No errors. You chose: post.');
});

test('the character count keeps up with typing and does not stop at the limit', async ({ page }) => {
  await open(page, '/textarea');
  const count = page.locator('.nhsw-character-count__status').first();
  await expect(count).toHaveText('You have 100 characters remaining');

  await page.getByLabel('Why do you need').pressSequentially('A sore throat');
  await expect(count).toHaveText('You have 87 characters remaining');

  await page.getByLabel('Why do you need').fill('x'.repeat(101));
  await expect(count).toHaveText('You have 1 character too many');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#reason-error')).toContainText('must be 100 characters or less');
  await expect(count).toHaveText('You have 1 character too many');
  await expectNoViolations(page);
});

test('a date can be typed or chosen from the calendar', async ({ page }) => {
  await open(page, '/date-picker');
  const input = page.locator('#booking');

  await input.fill('31-Feb-2026');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#booking-error')).toContainText('Booking date must be a real date');
  await expect(input).toHaveValue('31-Feb-2026');

  await input.fill('27-Jun-2025');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toHaveText('No errors. You chose 27 June 2025.');

  await page.getByRole('button', { name: /Open calendar for Booking date/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  // The design system's script (nhsw-date-picker.js) puts aria-selected on each day's button, where ARIA
  // doesn't allow it. That needs fixing there. Take this exception out when it is.
  await expectNoViolations(page, { except: '.nhsw-date-picker__calendar' });
  await chooseDay(page, '12 June 2025');
  await expect(input).toHaveValue('12-Jun-2025');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toHaveText('No errors. You chose 12 June 2025.');
});

test('the calendar fills in separate day, month and year boxes', async ({ page }) => {
  await open(page, '/date-picker');
  await page.locator('#follow-up-day').fill('5');
  await page.locator('#follow-up-month').fill('6');
  await page.locator('#follow-up-year').fill('2025');
  await expect(status(page, 1)).toHaveText('The date: 5 June 2025');

  await page.getByRole('button', { name: /Open calendar for Follow-up date/ }).click();
  await chooseDay(page, '20 June 2025');
  await expect(page.locator('#follow-up-day')).toHaveValue('20');
  await expect(status(page, 1)).toHaveText('The date: 20 June 2025');
});

test('a date typed as soon as the boxes appear is kept, even on a slow connection', async ({ page }) => {
  await page.routeWebSocket(/_blazor/, (ws) => {
    ws.connectToServer().onMessage((message) => setTimeout(() => ws.send(message), 300));
  });
  await open(page, '/date-picker');

  await page.locator('#follow-up-day').fill('5');
  await page.locator('#follow-up-month').fill('6');
  await page.locator('#follow-up-year').fill('2025');

  await expect(status(page, 1)).toHaveText('The date: 5 June 2025');
  await expect(page.locator('#follow-up-day')).toHaveValue('5');
});

test('an autocomplete item can be chosen with the keyboard', async ({ page }) => {
  await open(page, '/autocomplete');
  const input = page.getByRole('combobox', { name: 'Nearest town' });

  await input.pressSequentially('card');
  const options = page.locator('#town-listbox').getByRole('option');
  await expect(options).toHaveText(['Cardiff', 'Cardigan']);
  await expectNoViolations(page);
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('Cardigan');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toHaveText('No errors. You chose Cardigan.');

  await input.fill('Atlantis');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#town-error')).toContainText('Select a town from the list');
  await expect(input).toHaveValue('Atlantis');

  // The list still works after Blazor has drawn the error.
  await input.fill('');
  await input.pressSequentially('swan');
  await options.first().click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toHaveText('No errors. You chose Swansea.');
});

test('an autocomplete can search in C#', async ({ page }) => {
  await open(page, '/autocomplete');
  const input = page.getByRole('combobox', { name: 'School' });

  await input.pressSequentially('example');
  const options = page.locator('#school-listbox').getByRole('option');
  await expect(options).toHaveCount(2);
  await options.nth(1).click();
  await expect(input).toHaveValue('Example Park Primary School');
  await expect(status(page, 1)).toHaveText("The school's code: S2");

  await input.press('Backspace');
  await expect(status(page, 1)).toHaveText("The school's code: none yet");
});

test('a chosen file is named and checked', async ({ page }) => {
  await open(page, '/file-upload');
  const input = page.locator('#letter');
  const file = (name) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from('test') });

  await input.setInputFiles(file('letter.exe'));
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#letter-error')).toContainText('must be a PDF, JPG or PNG');
  await expect(page.locator('.nhsw-file-upload__status')).toHaveText('letter.exe');

  await input.setInputFiles(file('letter.pdf'));
  await expect(page.locator('.nhsw-file-upload__status')).toHaveText('letter.pdf');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(status(page)).toHaveText('No errors. You chose letter.pdf.');
  await expectNoViolations(page);
});

test('tabs work with the arrow keys and keep their place when Blazor redraws them', async ({ page }) => {
  await open(page, '/tabs');
  await page.getByRole('button', { name: 'Mark one as read' }).click();
  await expect(page.getByText('You have 1 new results.')).toBeVisible();

  const tabs = page.getByRole('tab');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText("You've read 1 results.")).toBeVisible();
  await expect(page.getByText('You have 1 new results.')).toBeHidden();
  await expectNoViolations(page);
});

test('scripts start on a page reached by a link, not only on the first page', async ({ page }) => {
  // The script gives the tabs that aren't selected a tabindex of -1, so that's the sign it's started.
  const clickSecondTab = async () => {
    const tab = page.getByRole('tab').nth(1);
    await expect(tab).toHaveAttribute('tabindex', '-1');
    await tab.click();
  };
  await open(page, '/');
  await page.locator('.nhsw-side-nav').getByRole('link', { name: 'Tabs', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tabs' })).toBeVisible();

  await clickSecondTab();
  await expect(page.getByText("You've read 0 results.")).toBeVisible();

  await page.goBack();
  await page.goForward();
  await clickSecondTab();
  await expect(page.getByText("You've read 0 results.")).toBeVisible();
});

test.describe('filter', () => {
  const toggle = (page) => page.locator('#results-filter-toggle');
  const rows = (page) => page.locator('main table tbody tr');

  test('applying and removing filters changes the address, the results and focus', async ({ page }) => {
    await open(page, '/filter');
    await expect(rows(page)).toHaveCount(4);
    await toggle(page).click();
    await expectNoViolations(page);
    await page.getByLabel('Status').selectOption('Final');
    await page.getByLabel('Blood test').check();
    await page.getByRole('button', { name: 'Apply filters' }).click();

    await expect(rows(page)).toHaveCount(1);
    expect(new URL(page.url()).search).toBe('?test=Blood%20test&status=Final');
    await expect(page.locator('.nhsw-filter__chip')).toHaveCount(2);
    await expect(toggle(page)).toBeFocused();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expectNoViolations(page);

    await page.getByRole('link', { name: 'Remove filter: Final' }).click();
    await expect(rows(page)).toHaveCount(2);
    await expect(toggle(page)).toBeFocused();
    await toggle(page).click();
    await expect(page.getByLabel('Status')).toHaveValue('');
    await expect(page.getByLabel('Blood test')).toBeChecked();

    await page.goBack();
    await expect(rows(page)).toHaveCount(1);
  });

  test('closing without applying puts the answers back', async ({ page }) => {
    await open(page, '/filter?status=Draft&test=ECG');
    await expect(rows(page)).toHaveCount(1);
    await toggle(page).click();
    await page.getByLabel('Status').selectOption('Final');
    await page.getByLabel('ECG').uncheck();
    await page.getByLabel('X-ray').check();
    await toggle(page).click();
    await expect(page.getByLabel('Status')).toBeHidden();

    await toggle(page).click();
    await expect(page.getByLabel('Status')).toHaveValue('Draft');
    await expect(page.getByLabel('ECG')).toBeChecked();
    await expect(page.getByLabel('X-ray')).not.toBeChecked();
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(rows(page)).toHaveCount(1);
  });
});

test('pagination links change the page', async ({ page }) => {
  await open(page, '/pagination');
  const results = page.getByRole('navigation', { name: 'Results' });
  await results.getByRole('link', { name: 'Page 2', exact: true }).click();

  await expect(page.getByText('This is page 2 of 10.')).toBeVisible();
  await expect(results.locator('[aria-current=page]')).toHaveText(/2/);
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe('/pagination?page=2');
});

test('the timeout warning counts down and can be dismissed', async ({ page }) => {
  await open(page, '/timeout');
  await page.getByRole('button', { name: 'Show the timeout warning' }).click();
  const countdown = page.locator('[data-nhsw-timeout-countdown]');
  await expect(countdown).toHaveText(/1 minute/, { timeout: 5000 });
  await expectNoViolations(page);

  await page.getByRole('button', { name: 'Stay logged in' }).click();
  await expect(countdown).toHaveCount(0);
});

test('the header searches in C#', async ({ page }) => {
  await open(page, '/examples/service');
  await page.getByRole('searchbox').fill('flu');
  await page.getByRole('searchbox').press('Enter');
  await expect(status(page)).toHaveText('You searched for "flu".');
});

test('on a phone, links that do not fit are in a menu, and nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, '/examples/service');
  const menu = page.getByRole('button', { name: 'Browse More' });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.nhsw-site-header__menu-list').getByRole('link', { name: 'Your details' })).toBeVisible();
  await expectNoViolations(page);

  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
