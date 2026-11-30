const { test, expect } = require('@playwright/test');

const widths = { regular: null, full: 1, '34': 0.75, '23': 2 / 3, '12': 0.5, '14': 0.25, '13': 1 / 3 };

for (const width of [375, 1440]) {
  test(`a select is the same height as a text input beside it at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/examples/select-fluid-widths.html');
    await page.evaluate(() => {
      document.querySelector('main .nhsw-fluid-container').innerHTML = '<div style="display:flex;gap:16px;align-items:flex-start"><input class="nhsw-input nhsw-input--width-5" aria-label="Number"><select class="nhsw-select" aria-label="Region"><option>North Wales</option></select></div>';
    });
    const input = await page.locator('main .nhsw-input').boundingBox();
    const select = await page.locator('main .nhsw-select').boundingBox();
    expect(select.height).toBe(input.height);
  });
}

test('each fluid width select takes its share of the container from tablet', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/examples/select-fluid-widths.html');
  for (const [id, share] of Object.entries(widths)) {
    const [select, group] = await Promise.all([
      page.locator(`#sel-flw-${id}`).boundingBox(),
      page.locator(`#sel-flw-${id}`).locator('xpath=..').boundingBox(),
    ]);
    if (share === null) expect(select.width).toBeLessThan(group.width / 2);
    else expect(Math.abs(select.width - group.width * share), id).toBeLessThanOrEqual(1);
  }
});

test('fluid width selects fill the screen on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/examples/select-fluid-widths.html');
  for (const id of Object.keys(widths).filter((key) => key !== 'regular')) {
    const [select, group] = await Promise.all([
      page.locator(`#sel-flw-${id}`).boundingBox(),
      page.locator(`#sel-flw-${id}`).locator('xpath=..').boundingBox(),
    ]);
    expect(Math.abs(select.width - group.width), id).toBeLessThanOrEqual(1);
  }
});

for (const width of [375, 1440]) {
  test(`fixed width selects show their longest option and keep their width at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/examples/select-fixed-widths.html');
    await page.evaluate(() => document.fonts.ready);
    const results = await page.locator('select').evaluateAll((selects) => selects.map((select) => {
      const style = getComputedStyle(select);
      const context = document.createElement('canvas').getContext('2d');
      context.font = `${style.fontSize} ${style.fontFamily}`;
      const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const longest = Math.max(...[...select.options].map((option) => context.measureText(option.text).width));
      return { id: select.id, width: Math.round(select.getBoundingClientRect().width), fits: longest <= room };
    }));
    expect(results.map((r) => r.width)).toEqual([20, 10, 5, 4, 3, 2].map((characters) => Math.min(characters * 20 + 44, width - 32)));
    expect(results.filter((r) => !r.fits)).toEqual([]);
  });
}
