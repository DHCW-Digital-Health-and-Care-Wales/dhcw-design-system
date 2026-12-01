const { test, expect } = require('@playwright/test');

const spacing = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('hr.nhsw-section-break')].map((hr) => {
      const style = getComputedStyle(hr);
      return {
        classes: hr.className,
        top: style.marginTop,
        bottom: style.marginBottom,
        line: style.borderBottomWidth + ' ' + style.borderBottomStyle + ' ' + style.borderBottomColor,
        side: style.borderTopWidth + ' ' + style.borderLeftWidth,
      };
    }),
  );

test.describe('Section break examples', () => {
  const sizes = [
    ['m', '16px', '24px'],
    ['l', '32px', '40px'],
    ['xl', '48px', '56px'],
  ];

  for (const [size, mobile, tablet] of sizes) {
    test(`the ${size} size adds ${mobile} above and below on mobile and ${tablet} on a wider screen`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 });
      await page.goto('/examples/layout-section-break-sizes.html');
      const small = (await spacing(page)).find((hr) => hr.classes.split(' ').includes(`nhsw-section-break--${size}`));
      expect(small.top).toBe(mobile);
      expect(small.bottom).toBe(mobile);

      await page.setViewportSize({ width: 900, height: 700 });
      const wide = (await spacing(page)).find((hr) => hr.classes.split(' ').includes(`nhsw-section-break--${size}`));
      expect(wide.top).toBe(tablet);
      expect(wide.bottom).toBe(tablet);
    });
  }

  test('a visible section break draws a 1px grey line below it and nothing above or at the sides', async ({ page }) => {
    await page.goto('/examples/layout-section-break.html');
    const [hr] = await spacing(page);
    expect(hr.line).toBe('1px solid rgb(216, 221, 224)');
    expect(hr.side).toBe('0px 0px');
  });

  test('a section break without the visible modifier only adds space', async ({ page }) => {
    await page.goto('/examples/layout-section-break-no-line.html');
    const [hr] = await spacing(page);
    expect(hr.line.startsWith('0px')).toBe(true);
    expect(hr.top).not.toBe('0px');
  });

  test('is a real hr, so assistive technology can announce it as a separator', async ({ page }) => {
    await page.goto('/examples/layout-section-break.html');
    await expect(page.getByRole('separator')).toHaveCount(1);
  });
});

test.describe('Section break on the Layout page', () => {
  test('has a Section break heading, with an example and code for each variant', async ({ page }) => {
    await page.goto('/styles/layout.html');
    await expect(page.getByRole('heading', { level: 2, name: 'Section break' })).toBeVisible();
    for (const name of ['layout-section-break', 'layout-section-break-sizes', 'layout-section-break-no-line']) {
      await expect(page.locator(`iframe[src*="/examples/${name}.html"]`)).toHaveCount(1);
      await expect(page.locator(`#code-${name}`)).toHaveCount(1);
    }
  });
});
