const { expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function describeViolations(violations) {
  return violations
    .map((v) => `[${v.impact}] ${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`)
    .join('\n\n');
}

async function expectNoViolations(page, { except } = {}) {
  const axe = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  const results = await (except ? axe.exclude(except) : axe).analyze();
  expect(results.violations, describeViolations(results.violations)).toEqual([]);
}

// The page is drawn on the server first and only becomes interactive once Blazor connects.
// The demo then moves focus to the h1 (FocusOnNavigate), so that's the sign it's ready. It's the first
// one, because the examples of a panel and a hero have an h1 of their own.
async function ready(page) {
  await expect(page.locator('h1').first()).toBeFocused({ timeout: 20000 });
}

// Submits a page that was just opened. It waits first, because a form submitted before Blazor connects
// is sent by the browser instead, which loads the page again and loses the answers.
async function submitAndSeeError(page, button, error) {
  await ready(page);
  await button.click();
  await expect(error).toBeVisible();
}

module.exports = { expectNoViolations, ready, submitAndSeeError };
