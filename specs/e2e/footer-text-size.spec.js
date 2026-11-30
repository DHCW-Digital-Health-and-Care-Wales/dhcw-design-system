const { test, expect } = require('@playwright/test');

const PAGES = [
  '/index.html',
  '/prototype-kit/guides.html',
  '/examples/footer-default.html',
  '/examples/footer-licence.html',
  '/examples/footer-navigation.html',
  '/examples/footer-no-links.html',
];

for (const width of [375, 1440]) {
  for (const url of PAGES) {
    test(`every piece of footer text is 16px on ${url} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(url);
      const sizes = await page.locator('.nhsw-site-footer').evaluateAll((footers) => footers.flatMap((footer) => {
        const walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
        const found = [];
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent.trim();
          const parent = walker.currentNode.parentElement;
          if (text && !parent.closest('svg')) found.push([text.slice(0, 30), getComputedStyle(parent).fontSize]);
        }
        return found;
      }));
      expect(sizes.length).toBeGreaterThan(0);
      expect(sizes.filter(([, size]) => size !== '16px')).toEqual([]);
    });
  }
}
