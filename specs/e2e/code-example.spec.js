const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const PAGE = '/prototype-kit/create-a-new-prototype/build-the-prototype.html';
const FIRST_SNIPPET = '<a class="nhsw-link" href="/start">Continue</a>';

const boxes = (page) => page.locator('.nhsw-code-example--boxed');

test.describe('Code snippets in the prototype kit', () => {
  test('are shown in a white box with a grey outline, inside a grey area', async ({ page }) => {
    await page.goto(PAGE);
    await expect(boxes(page)).toHaveCount(3);
    const styles = await boxes(page).first().evaluate((area) => {
      const box = area.querySelector('.nhsw-code-example__box');
      return {
        area: getComputedStyle(area).backgroundColor,
        box: getComputedStyle(box).backgroundColor,
        border: getComputedStyle(box).borderTopWidth + ' ' + getComputedStyle(box).borderTopColor,
      };
    });
    expect(styles).toEqual({ area: 'rgb(240, 244, 245)', box: 'rgb(255, 255, 255)', border: '1px rgb(216, 221, 224)' });
  });

  test('have the copy button inside the box, at the top right, above the code', async ({ page }) => {
    await page.goto(PAGE);
    const layout = await boxes(page).first().evaluate((area) => {
      const box = area.querySelector('.nhsw-code-example__box').getBoundingClientRect();
      const button = area.querySelector('[data-nhsw-copy-code]').getBoundingClientRect();
      const code = area.querySelector('pre').getBoundingClientRect();
      return { insideBox: button.left >= box.left && button.right <= box.right && button.top >= box.top, rightGap: box.right - button.right, above: button.bottom <= code.top };
    });
    expect(layout.insideBox).toBe(true);
    expect(layout.above).toBe(true);
    expect(layout.rightGap).toBe(25);
  });

  test('colour the code the way the documentation site does', async ({ page }) => {
    await page.goto(PAGE);
    const colours = await boxes(page).first().evaluate((area) => {
      const colour = (selector) => getComputedStyle(area.querySelector(selector)).color;
      return { tag: colour('.nhsw-code-token--tag'), attr: colour('.nhsw-code-token--attr'), value: colour('.nhsw-code-token--value') };
    });
    expect(colours).toEqual({ tag: 'rgb(27, 54, 93)', attr: 'rgb(0, 127, 59)', value: 'rgb(213, 40, 27)' });
  });

  test('scroll sideways inside the box on a small screen, without the page scrolling sideways', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(PAGE);
    const wide = boxes(page).nth(1).locator('pre');
    const overflow = await wide.evaluate((pre) => ({ scrolls: pre.scrollWidth > pre.clientWidth, overflowX: getComputedStyle(pre).overflowX, focusable: pre.tabIndex }));
    expect(overflow).toEqual({ scrolls: true, overflowX: 'auto', focusable: 0 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('have no accessibility problems', async ({ page }) => {
    await page.goto(PAGE);
    const results = await new AxeBuilder({ page }).include('.nhsw-code-example--boxed').analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });

  test('show no button without JavaScript, because it could not work', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(PAGE);
    await expect(page.locator('[data-nhsw-copy-code]').first()).toBeHidden();
    await expect(page.locator('.nhsw-code-example--boxed pre').first()).toBeVisible();
    await context.close();
  });
});

test.describe('Copy code in a real browser', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('puts the exact code on the clipboard, and confirms it', async ({ page }) => {
    await page.goto(PAGE);
    const button = page.locator('[data-nhsw-copy-code]').first();
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveText('Copied!');
    await expect(page.locator('[data-nhsw-copy-status]').first()).toHaveText('Code copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(FIRST_SNIPPET);
    await expect(button).toHaveText('Copy code', { timeout: 4000 });
  });

  test('copies the whole of a multi-line snippet, with its line breaks and indentation', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('[data-nhsw-copy-code]').nth(1).click();
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied.startsWith('<form method="post" action="/contact">\n  {{ nhswRadios({')).toBe(true);
    expect(copied.endsWith('</form>')).toBe(true);
    expect(copied).not.toContain('{% raw %}');
    expect(copied).not.toContain('<span');
  });

  test('can be stopped and started again, as a single-page app would, and copies once', async ({ page }) => {
    await page.goto(PAGE);
    await page.evaluate(() => {
      window.copies = 0;
      const original = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = (text) => {
        window.copies += 1;
        return original(text);
      };
    });
    const button = page.locator('[data-nhsw-copy-code]').first();

    await page.evaluate(() => window.NhswBehaviours.destroy());
    await expect(button).toBeHidden();
    await expect(button).toHaveText('Copy code');

    await page.evaluate(() => {
      window.NhswBehaviours.initAll();
      window.NhswBehaviours.initAll();
    });
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveText('Copied!');
    expect(await page.evaluate(() => window.copies)).toBe(1);
  });

  test('works on a snippet added after the page loaded', async ({ page }) => {
    await page.goto(PAGE);
    await page.evaluate(() => {
      const holder = document.createElement('div');
      holder.id = 'added';
      holder.innerHTML =
        '<div class="nhsw-code-example nhsw-code-example--boxed"><div class="nhsw-code-example__box">' +
        '<button type="button" class="nhsw-button nhsw-code-example__copy" data-nhsw-copy-code hidden>Copy code</button>' +
        '<pre tabindex="0"><code>npm run dev</code></pre><span role="status" data-nhsw-copy-status></span></div></div>';
      document.querySelector('#maincontent').appendChild(holder);
      window.NhswBehaviours.initAll(holder);
    });
    const button = page.locator('#added [data-nhsw-copy-code]');
    await expect(button).toBeVisible();
    await button.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm run dev');
  });
});
