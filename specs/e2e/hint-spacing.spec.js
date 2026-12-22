const { test, expect } = require('@playwright/test');

test.describe('space between a label or legend and its hint', () => {
  for (const [name, url, selector, expected] of [
    ['label', '/examples/input-hint.html', '.nhsw-label', 4],
    ['legend', '/examples/checkboxes-hints.html', '.nhsw-fieldset__legend', 16],
  ]) {
    test(`${name} to hint is ${expected}px`, async ({ page }) => {
      await page.goto(url);
      const gap = await page.evaluate((sel) => {
        const head = document.querySelector(`${sel}:has(+ .nhsw-hint)`);
        if (!head) return null;
        return document.querySelector(`${sel}:has(+ .nhsw-hint) + .nhsw-hint`).getBoundingClientRect().top - head.getBoundingClientRect().bottom;
      }, selector);
      expect(gap).toBe(expected);
    });
  }

  for (const [name, url, selector, expected] of [
    ['hint after a standard label', '/examples/input-hint.html', '.nhsw-label + .nhsw-hint', 8],
    ['hint after an XL label', '/examples/textarea-default.html', '.nhsw-label--xl + .nhsw-hint', 16],
    ['hint after a legend', '/examples/date-input-default.html', '.nhsw-fieldset__legend + .nhsw-hint', 16],
    ['error message in a text field', '/examples/textarea-error.html', '.nhsw-error-message', 16],
    ['error message in a date input', '/examples/date-input-error-1.html', '.nhsw-error-message', 16],
  ]) {
    test(`${name} to the field is ${expected}px`, async ({ page }) => {
      await page.goto(url);
      const gap = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        return el.nextElementSibling.getBoundingClientRect().top - el.getBoundingClientRect().bottom;
      }, selector);
      expect(gap).toBe(expected);
    });
  }

  test('checkbox and radio hints keep no space below them', async ({ page }) => {
    for (const [url, selector] of [
      ['/examples/checkboxes-hints.html', '.nhsw-checkboxes__hint'],
      ['/examples/radios-hints.html', '.nhsw-radios__hint'],
    ]) {
      await page.goto(url);
      await expect(page.locator(selector).first()).toHaveCSS('margin-bottom', '0px');
    }
  });
});
