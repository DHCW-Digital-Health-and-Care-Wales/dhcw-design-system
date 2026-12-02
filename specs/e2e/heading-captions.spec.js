const { test, expect } = require('@playwright/test');

const pairs = [
  ['nhsw-caption-xl', 'H1'],
  ['nhsw-caption-l', 'H2'],
  ['nhsw-caption-m', 'H3'],
];

test.describe('Headings with captions example', () => {
  for (const [caption, heading] of pairs) {
    test(`${caption} sits directly above an ${heading} heading`, async ({ page }) => {
      await page.goto('/examples/typography-captions.html');
      const next = await page.locator(`.${caption}`).evaluate((el) => el.nextElementSibling.tagName);
      expect(next).toBe(heading);
    });
  }

  test('captions use the secondary text colour, regular weight, and 8px of space below', async ({ page }) => {
    await page.goto('/examples/typography-captions.html');
    const styles = await page.locator('[class*="nhsw-caption-"]').evaluateAll((els) =>
      els.map((el) => {
        const style = getComputedStyle(el);
        return { color: style.color, weight: style.fontWeight, display: style.display, bottom: style.marginBottom };
      }),
    );
    expect(styles).toHaveLength(3);
    for (const style of styles) {
      expect(style).toEqual({ color: 'rgb(76, 98, 114)', weight: '400', display: 'block', bottom: '8px' });
    }
  });

  test('a caption is smaller than the heading it belongs to', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.goto('/examples/typography-captions.html');
    const sizes = await page.evaluate(() =>
      [...document.querySelectorAll('[class*="nhsw-caption-"]')].map((caption) => ({
        caption: parseFloat(getComputedStyle(caption).fontSize),
        heading: parseFloat(getComputedStyle(caption.nextElementSibling).fontSize),
      })),
    );
    for (const size of sizes) expect(size.caption).toBeLessThan(size.heading);
  });
});

test.describe('Headings with captions on the Typography page', () => {
  test('has the section, with the example, its code and a link to the NHS Digital Service Manual', async ({ page }) => {
    await page.goto('/styles/typography.html');
    await expect(page.getByRole('heading', { level: 3, name: 'Headings with captions' })).toBeVisible();
    await expect(page.locator('iframe[src*="/examples/typography-captions.html"]')).toHaveCount(1);
    await expect(page.locator('#code-typography-captions')).toHaveCount(1);
    await expect(page.getByRole('link', { name: /headings with captions in the NHS Digital Service Manual/i })).toHaveAttribute(
      'href',
      'https://service-manual.nhs.uk/design-system/styles/typography',
    );
  });
});
