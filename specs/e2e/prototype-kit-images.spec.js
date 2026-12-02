const { test, expect } = require('@playwright/test');

const pages = [
  '/prototype-kit/set-up-your-computer/install-github-desktop.html',
  '/prototype-kit/create-a-new-prototype/make-your-first-change.html',
  '/prototype-kit/create-a-new-prototype/publish-and-share.html',
  '/prototype-kit/work-on-an-existing-prototype/make-your-first-change.html',
  '/prototype-kit/work-on-an-existing-prototype/get-access-to-the-prototype.html',
];

const figures = (page) =>
  page.locator('figure.nhsw-example-screenshot').evaluateAll((els) =>
    els.map((figure) => {
      const style = getComputedStyle(figure);
      const image = figure.querySelector('img');
      const caption = figure.querySelector('figcaption');
      const imageStyle = getComputedStyle(image);
      return {
        classes: figure.className,
        background: style.backgroundColor,
        padding: style.paddingTop + ' ' + style.paddingLeft,
        imageBorder: imageStyle.borderTopWidth + ' ' + imageStyle.borderLeftWidth,
        imageOutline: imageStyle.outlineStyle,
        imageBottom: image.getBoundingClientRect().bottom,
        captionTop: caption ? caption.getBoundingClientRect().top : null,
        captionText: caption ? caption.textContent.trim() : null,
        figureLeft: figure.getBoundingClientRect().left,
        imageLeft: image.getBoundingClientRect().left,
      };
    }),
  );

test.describe('Prototype kit screenshots', () => {
  for (const url of pages) {
    test(`${url} shows each image in a white box, with no outline`, async ({ page }) => {
      await page.setViewportSize({ width: 900, height: 800 });
      await page.goto(url);
      const shown = await figures(page);
      expect(shown.length).toBeGreaterThan(0);
      for (const figure of shown) {
        expect(figure.classes).toContain('nhsw-example-screenshot--boxed');
        expect(figure.background).toBe('rgb(255, 255, 255)');
        expect(figure.padding).toBe('8px 8px');
        expect(figure.imageBorder).toBe('0px 0px');
        expect(figure.imageOutline).toBe('none');
        expect(figure.imageLeft - figure.figureLeft).toBe(8);
      }
    });
  }

  test('the box keeps 8px of padding on a small screen', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(pages[0]);
    const [figure] = await figures(page);
    expect(figure.padding).toBe('8px 8px');
  });

  test('the box hugs its image, with 8px on the right as well as the left', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    for (const url of pages) {
      await page.goto(url);
      const gaps = await page.locator('figure.nhsw-example-screenshot--boxed').evaluateAll((els) =>
        els.map((figure) => figure.getBoundingClientRect().right - figure.querySelector('img').getBoundingClientRect().right),
      );
      for (const gap of gaps) expect(gap, url).toBe(8);
    }
  });

  test('a caption sits underneath its image, and Before comes before After', async ({ page }) => {
    for (const url of ['/prototype-kit/create-a-new-prototype/make-your-first-change.html', '/prototype-kit/work-on-an-existing-prototype/make-your-first-change.html']) {
      await page.goto(url);
      const shown = (await figures(page)).filter((figure) => figure.captionText);
      expect(shown.map((figure) => figure.captionText), url).toEqual(['Before', 'After']);
      for (const figure of shown) expect(figure.captionTop).toBeGreaterThanOrEqual(figure.imageBottom);
    }
  });

  test('screenshots on the component pages keep their own look: no box', async ({ page }) => {
    await page.goto('/components/buttons.html');
    const shown = await figures(page);
    expect(shown.length).toBeGreaterThan(0);
    for (const figure of shown) {
      expect(figure.classes).not.toContain('--boxed');
      expect(figure.background).toBe('rgba(0, 0, 0, 0)');
    }
  });
});
