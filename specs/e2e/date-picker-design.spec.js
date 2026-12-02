const { test, expect } = require('@playwright/test');

test.describe('Date picker matches the V2 designs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/examples/date-picker-default.html');
  });

  test('calendar button is blue, turns light grey with a navy icon on hover, and yellow on focus', async ({ page }) => {
    const toggle = page.locator('.nhsw-date-picker__toggle');
    await expect(toggle).toHaveCSS('background-color', 'rgb(0, 90, 168)');
    await toggle.hover();
    await expect(toggle).toHaveCSS('background-color', 'rgb(219, 224, 227)');
    await expect(toggle).toHaveCSS('color', 'rgb(14, 27, 47)');
    await page.mouse.move(0, 0);
    await toggle.focus();
    await expect(toggle).toHaveCSS('background-color', 'rgb(255, 235, 59)');
  });

  test('the opened calendar shows today outlined and the focused date yellow, with the grid outlined in yellow', async ({ page }) => {
    await page.locator('.nhsw-date-picker__toggle').click();
    const focused = page.locator('.nhsw-date-picker__day:focus');
    await expect(focused).toHaveCSS('background-color', 'rgb(255, 235, 59)');
    await expect(focused).toHaveCSS('box-shadow', 'rgb(33, 43, 50) 0px -3px 0px 0px inset');
    await expect(page.locator('.nhsw-date-picker__calendar')).toHaveCSS('outline-color', 'rgb(255, 235, 59)');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.nhsw-date-picker__day--today').first()).toHaveCSS('border-top-width', '1px');
  });

  test('the footer reads Select then Close, side by side at their natural width, with no shortcut row', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.locator('.nhsw-date-picker__toggle').click();
    const boxes = await page.locator('.nhsw-date-picker__dialog-footer .nhsw-button').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
    expect(boxes).toHaveLength(2);
    await expect(page.locator('.nhsw-date-picker__dialog-footer .nhsw-button')).toHaveText(['Select', 'Close']);
    await expect(page.locator('.nhsw-date-picker__shortcut')).toHaveCount(0);
    expect(boxes[0].top).toBe(boxes[1].top);
    expect(boxes[1].right).toBeLessThanOrEqual(375);
  });

  test('the separated layout has Day, Month and Year boxes, with the calendar button beside them filling them in', async ({ page }) => {
    await page.goto('/examples/date-picker-separated.html');
    await expect(page.locator('.nhsw-date-input__label')).toHaveText(['Day', 'Month', 'Year']);
    const boxes = await page.locator('.nhsw-date-picker__part, .nhsw-date-picker__toggle').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
    expect(boxes).toHaveLength(4);
    expect(boxes[3].left - boxes[2].right).toBeGreaterThanOrEqual(16);
    expect(boxes[3].bottom).toBeCloseTo(boxes[2].bottom, 0);
    await page.locator('.nhsw-date-picker__toggle').click();
    await page.locator('.nhsw-date-picker__day:not(.nhsw-date-picker__day--other-month)').nth(9).click();
    await page.locator('.nhsw-date-picker__ok-button').click();
    const today = new Date();
    await expect(page.locator('.nhsw-date-picker__part--day')).toHaveValue('10');
    await expect(page.locator('.nhsw-date-picker__part--month')).toHaveValue(String(today.getMonth() + 1));
    await expect(page.locator('.nhsw-date-picker__part--year')).toHaveValue(String(today.getFullYear()));
  });

  test('on mobile the combined box is 204px wide, and the calendar fits the screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const group = await page.locator('.nhsw-date-picker__input-group').evaluate((el) => el.getBoundingClientRect().width);
    expect(group).toBe(204);
    await page.locator('.nhsw-date-picker__toggle').click();
    const dialog = await page.locator('.nhsw-date-picker__dialog').evaluate((el) => el.getBoundingClientRect());
    expect(dialog.right).toBeLessThanOrEqual(320);
  });

  test('the arrows match the Figma sizes, and the footer buttons are at least 64px wide and 40px tall', async ({ page }) => {
    await page.locator('.nhsw-date-picker__toggle').click();
    const sizes = await page.locator('.nhsw-date-picker__nav-button svg').evaluateAll((els) => els.map((el) => [el.getAttribute('width'), el.getAttribute('height')].join('x')));
    expect(sizes).toEqual(['14x12', '8x12', '8x12', '14x12']);
    const buttons = await page.locator('.nhsw-date-picker__dialog-footer .nhsw-button').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [r.width, r.height]; }));
    for (const [width, height] of buttons) {
      expect(width).toBeGreaterThanOrEqual(64);
      expect(height).toBe(40);
    }
  });
});
