import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/** A test that also fails if the page reports a mistake: a script error, or anything React warns about. */
export const test = base.extend<{ noMistakes: void }>({
  noMistakes: [
    async ({ page }, use) => {
      const mistakes: string[] = [];
      page.on('pageerror', (error) => mistakes.push(error.message));
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) mistakes.push(message.text());
      });
      await use();
      expect(mistakes).toEqual([]);
    },
    { auto: true },
  ],
});

/** Checks the page with axe-core: WCAG 2.0, 2.1 and 2.2, A and AA. */
export async function expectNoViolations(page: Page, { except }: { except?: string } = {}) {
  // The two packages can come with different copies of Playwright's types.
  const axe = new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
  const { violations } = await (except ? axe.exclude(except) : axe).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

export { expect };
