import type { Page } from '@playwright/test';
import { expect, expectNoViolations, test } from './helpers.js';

// Components whose behaviour needs a real browser, because they use the design system's own scripts alongside React.

const status = (page: Page, index = 0) => page.locator('main p[role=status]').nth(index);
const continueButton = (page: Page) => page.getByRole('button', { name: 'Continue' }).first();

async function chooseDay(page: Page, day: string) {
  const calendar = page.getByRole('dialog');
  await calendar.getByRole('button', { name: day, exact: true }).click();
  await calendar.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(calendar).toBeHidden();
}

test('the skip link moves focus to the main content and stays on the page', async ({ page }) => {
  await page.goto('/tag');
  await page.keyboard.press('Tab');
  await expect(page.locator('.nhsw-skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/tag');
});

test("pressing Enter submits a form and shows the design system's error, not the browser's", async ({ page }) => {
  await page.goto('/text-input');
  const submit = async (label: string, answer: string) => {
    await page.getByLabel(label).fill(answer);
    await page.getByLabel(label).press('Enter');
  };
  await submit('What is your full name?', '');
  await expect(page.locator('#full-name-error')).toHaveText('Error: Enter your full name');
  await submit('Email address', 'this is a test');
  await expect(page.locator('#email-error')).toHaveText('Error: Enter an email address in the correct format, like name@example.com');
  await submit('Email address', 'name@example.com');
  await expect(page.locator('#email-error')).toHaveCount(0);
  await submit('Weight in kilograms', 'heavy');
  await expect(page.locator('#weight-error')).toHaveText('Error: Weight in kilograms must be a number, like 72.5');
  await submit('Weight in kilograms', '72.5 KG');
  await expect(page.getByText('No errors. The value is "72.5 KG".')).toBeVisible();
  await expect(page).toHaveURL(/\/text-input$/);
});

test('on a phone, every page has a link back to the list of components', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/tag');
  await expect(page.locator('.nhsw-side-nav')).toBeHidden();
  await page.getByRole('link', { name: 'Back to Components' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'All components' })).toBeFocused();
});

test('radios ask a follow-up question only when its option is chosen', async ({ page }) => {
  await page.goto('/radios');
  const email = page.getByLabel('Email address');
  await expect(email).toBeHidden();
  await page.getByLabel('Email', { exact: true }).check();
  await expect(email).toBeVisible();
  await continueButton(page).click();
  await expectNoViolations(page);
  await page.getByRole('link', { name: 'Enter your email address' }).click();
  await expect(email).toBeFocused();
  await page.getByLabel('Post').check();
  await expect(email).toBeHidden();
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose: post.');
});

test('checkboxes: an exclusive option unticks the others, and follow-ups show', async ({ page }) => {
  await page.goto('/checkboxes');
  await page.getByLabel('Phone', { exact: true }).check();
  await expect(page.getByLabel('Phone number')).toBeVisible();
  await page.getByLabel('Do not contact me').check();
  await expect(page.getByLabel('Phone', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('Phone number')).toBeHidden();
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose: none.');
});

test('the character count keeps up with typing and does not stop at the limit', async ({ page }) => {
  await page.goto('/textarea');
  const count = page.locator('.nhsw-character-count__status').first();
  await expect(count).toHaveText('You have 100 characters remaining');
  await page.getByLabel('Why do you need').pressSequentially('A sore throat');
  await expect(count).toHaveText('You have 87 characters remaining');
  await page.getByLabel('Why do you need').fill('x'.repeat(101));
  await expect(count).toHaveText('You have 1 character too many');
  await continueButton(page).click();
  await expect(page.locator('#reason-error')).toHaveText('Error: Reason must be 100 characters or less');
  await expect(count).toHaveText('You have 1 character too many');
  await expectNoViolations(page);
});

test('a date can be typed or chosen from the calendar', async ({ page }) => {
  await page.goto('/date-picker');
  const input = page.locator('#booking');
  await input.fill('31-Feb-2026');
  await continueButton(page).click();
  await expect(page.locator('#booking-error')).toContainText('Booking date must be a real date');
  await expect(input).toHaveValue('31-Feb-2026');

  await input.fill('27-Jun-2025');
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose 27 June 2025.');

  await page.getByRole('button', { name: /Open calendar for Booking date/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  // The design system's script (nhsw-date-picker.js) puts aria-selected on each day's button, where ARIA
  // doesn't allow it. That needs fixing there. Take this exception out when it is.
  await expectNoViolations(page, { except: '.nhsw-date-picker__calendar' });
  await chooseDay(page, '12 June 2025');
  await expect(input).toHaveValue('12-Jun-2025');
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose 12 June 2025.');
});

test('the calendar fills in separate day, month and year boxes', async ({ page }) => {
  await page.goto('/date-picker');
  await page.locator('#follow-up-day').fill('5');
  await page.locator('#follow-up-month').fill('6');
  await page.locator('#follow-up-year').fill('2025');
  await expect(status(page, 1)).toHaveText('The date: 5 June 2025');
  await page.getByRole('button', { name: /Open calendar for Follow-up date/ }).click();
  await chooseDay(page, '20 June 2025');
  await expect(page.locator('#follow-up-day')).toHaveValue('20');
  await expect(status(page, 1)).toHaveText('The date: 20 June 2025');
});

test('an autocomplete item can be chosen with the keyboard or mouse', async ({ page }) => {
  await page.goto('/autocomplete');
  const input = page.getByRole('combobox', { name: 'Nearest town' });
  const options = page.locator('#town-listbox').getByRole('option');
  await input.pressSequentially('card');
  await expect(options).toHaveText(['Cardiff', 'Cardigan']);
  await expectNoViolations(page);
  for (const key of ['ArrowDown', 'ArrowDown', 'Enter']) await input.press(key);
  await expect(input).toHaveValue('Cardigan');
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose Cardigan.');

  await input.fill('Atlantis');
  await continueButton(page).click();
  await expect(page.locator('#town-error')).toContainText('Select a town from the list');
  await expect(input).toHaveValue('Atlantis');

  // The list still works after React has drawn the error.
  await input.fill('');
  await input.pressSequentially('swan');
  await options.first().click();
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose Swansea.');
});

test('an autocomplete can use your own search', async ({ page }) => {
  await page.goto('/autocomplete');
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
  await page.goto('/file-upload');
  const file = (name: string) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from('test') });
  const input = page.locator('#letter');
  await input.setInputFiles(file('letter.exe'));
  await continueButton(page).click();
  await expect(page.locator('#letter-error')).toContainText('must be a PDF, JPG or PNG');
  await expect(page.locator('.nhsw-file-upload__status')).toHaveText('letter.exe');
  await input.setInputFiles(file('letter.pdf'));
  await continueButton(page).click();
  await expect(status(page)).toHaveText('No errors. You chose letter.pdf.');
  await expectNoViolations(page);
});

test('tabs work with the arrow keys and keep their place when React redraws them', async ({ page }) => {
  await page.goto('/tabs');
  const tabs = page.getByRole('tab');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Mark one as read' }).click();
  await expect(page.getByText("You've read 1 results.")).toBeVisible();
  await expect(page.getByText('You have 1 new results.')).toBeHidden();
  await expectNoViolations(page);
});

test('scripts start on a page reached by a link, and again after going back', async ({ page }) => {
  await page.goto('/');
  await page.locator('.nhsw-side-nav').getByRole('link', { name: 'Tabs', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tabs' })).toBeFocused();
  const readSecondTab = async () => {
    await page.getByRole('tab').nth(1).click();
    await expect(page.getByText("You've read 0 results.")).toBeVisible();
  };
  await readSecondTab();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'All components' })).toBeVisible();
  await page.goForward();
  await readSecondTab();
});

test('an expander opens', async ({ page }) => {
  await page.goto('/expander');
  await page.getByRole('button', { name: 'Opening times' }).click();
  await expect(page.locator('#expander-opening-times')).toBeVisible();
  await expectNoViolations(page);
});

test.describe('filter', () => {
  const toggle = (page: Page) => page.locator('#results-filter-toggle');
  const rows = (page: Page) => page.locator('main table tbody tr');

  test('applying and removing filters changes the address, the results and focus', async ({ page }) => {
    await page.goto('/filter');
    await expect(rows(page)).toHaveCount(4);
    await toggle(page).click();
    await expectNoViolations(page);
    await page.getByLabel('Status').selectOption('Final');
    await page.getByLabel('Blood test').check();
    await expect(rows(page)).toHaveCount(4);
    await page.getByRole('button', { name: 'Apply filters' }).click();

    await expect(rows(page)).toHaveCount(1);
    expect(new URL(page.url()).search).toBe('?test=Blood+test&status=Final');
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
    await page.goto('/filter?status=Draft&test=ECG');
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
  });
});

test('pagination links change the page without loading it again', async ({ page }) => {
  await page.goto('/pagination');
  await page.evaluate(() => Object.assign(window, { stillHere: true }));
  const results = page.getByRole('navigation', { name: 'Results' });
  await results.getByRole('link', { name: 'Page 2', exact: true }).click();
  await expect(page.getByText('This is page 2 of 10.')).toBeVisible();
  await expect(results.locator('[aria-current=page]')).toHaveText('2');
  expect(new URL(page.url()).search).toBe('?page=2');
  expect(await page.evaluate(() => 'stillHere' in window)).toBe(true);
});

test('the timeout warning counts down and can be dismissed', async ({ page }) => {
  await page.goto('/timeout');
  await page.getByRole('button', { name: 'Show the timeout warning' }).click();
  const countdown = page.locator('[data-nhsw-timeout-countdown]');
  await expect(countdown).toHaveText('1 minute and 1 second', { timeout: 5000 });
  await expectNoViolations(page);
  await page.getByRole('button', { name: 'Stay logged in' }).click();
  await expect(countdown).toHaveCount(0);
});

test('the header searches in the app', async ({ page }) => {
  await page.goto('/examples/service');
  await page.getByRole('searchbox').fill('flu');
  await page.getByRole('searchbox').press('Enter');
  await expect(status(page)).toHaveText('You searched for "flu".');
});

test('on a phone, links that do not fit are in a menu, and nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/examples/service');
  const menu = page.getByRole('button', { name: 'Browse More' });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  const link = page.locator('.nhsw-site-header__menu-list').getByRole('link', { name: 'Your details' });
  await expect(link).toBeVisible();
  await expectNoViolations(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // The script moved this link out of React's list. It still goes to its page, without an error.
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Summary list' })).toBeVisible();
});
