const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { configure } = require('../../packages/web/src/nunjucks.config.js');

// nhswContentsList in a real browser (story ST-001). Tests are named after the story
// scenario they prove.
//
// Besides the docs site's example pages, these tests serve a small group of 5 pages
// (under /contents-list-group/) whose contents list is rendered by the real macro and
// styled by the real nhsw.min.css. That lets a test follow a link to another page in the
// group, and try Welsh or custom text, without adding example pages to the docs site.

const env = configure({ noCache: true });
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const ENGLISH = [
  ['what-is-amd', 'What is AMD?'],
  ['symptoms', 'Symptoms'],
  ['getting-diagnosed', 'Getting diagnosed'],
  ['treatments', 'Treatments'],
  ['living-with-amd', 'Living with AMD'],
];

// Welsh test data from content.md (Scenario wording). Drafts, [CY: needs translation].
const WELSH = {
  ariaLabel: 'Tudalennau yn y canllaw hwn',
  visuallyHiddenText: 'Cynnwys',
  pages: [
    ['what-is-amd', 'Beth yw AMD?'],
    ['symptoms', 'Symptomau'],
    ['getting-diagnosed', 'Cael diagnosis'],
    ['treatments', 'Triniaethau'],
    ['living-with-amd', 'Byw gydag AMD, gan gynnwys help gyda thasgau bob dydd, arian a grwpiau cymorth'],
  ],
};

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function groupPage({ slug, lang = 'en', pages = ENGLISH, params = {}, base = '/contents-list-group' }) {
  const items = pages.map(([s, text]) => ({ text, href: `${base}/${s}.html`, current: s === slug }));
  const contentsList = env.renderString(
    '{% from "contents-list/macro.njk" import nhswContentsList %}{{ nhswContentsList(params) }}',
    { params: { items, ...params } },
  );
  const title = (pages.find(([s]) => s === slug) || [null, 'Age-related macular degeneration (AMD)'])[1];
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <link rel="stylesheet" href="/assets/nhsw-fonts.css">
  <link rel="stylesheet" href="/dist/nhsw.min.css">
</head>
<body>
  <main class="nhsw-main-wrapper" id="maincontent">
    <div class="nhsw-width-container">
      <h1 class="nhsw-h1">${escape(title)}</h1>
      ${contentsList}
      <p class="nhsw-body">Page content.</p>
    </div>
  </main>
</body>
</html>`;
}

// Serves /contents-list-group/<slug>.html (English), /contents-list-group/cy/<slug>.html
// (Welsh) and /contents-list-group/overview.html (not one of the 5 pages).
async function serveGroup(page, params = {}) {
  await page.route(/\/contents-list-group\//, (route) => {
    const url = new URL(route.request().url());
    const welsh = url.pathname.includes('/cy/');
    const slug = url.pathname.split('/').pop().replace('.html', '');
    const body = welsh
      ? groupPage({ slug, lang: 'cy', pages: WELSH.pages, base: '/contents-list-group/cy', params: { ariaLabel: WELSH.ariaLabel, visuallyHiddenText: WELSH.visuallyHiddenText, ...params } })
      : groupPage({ slug, params });
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body });
  });
}

const contentsList = (page, name = 'Pages in this guide') => page.getByRole('navigation', { name });

async function noSidewaysScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

// Every item sits inside the viewport, and every line of its name starts at the same x,
// after the indent that holds the dash (so long names wrap in line after the dash).
async function itemLayout(page) {
  return page.locator('.nhsw-contents-list__item').evaluateAll((items) => items.map((li) => {
    const name = li.querySelector('a, span');
    const box = li.getBoundingClientRect();
    const lines = [...name.getClientRects()];
    return {
      text: name.textContent.trim(),
      right: box.right,
      left: box.left,
      viewport: document.documentElement.clientWidth,
      lineLefts: lines.map((r) => Math.round(r.left)),
      lineCount: lines.length,
      indent: Math.round(lines[0].left - box.left),
      dash: getComputedStyle(li, '::before').content,
    };
  }));
}

test.describe('Contents list: every page in the group, in order', () => {
  test('See every page in the group in order', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/symptoms.html');
    await expect(contentsList(page).getByRole('listitem')).toHaveText(ENGLISH.map(([, name]) => name));
    await expect(contentsList(page).getByRole('list')).toHaveCount(1);
  });

  test('See every page in the group in order (docs example page)', async ({ page }) => {
    await page.goto('/examples/contents-list-default.html');
    await expect(contentsList(page).getByRole('listitem')).toHaveText(ENGLISH.map(([, name]) => name));
  });

  test('Go to another page in the group', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/what-is-amd.html');
    await contentsList(page).getByRole('link', { name: 'Treatments' }).click();
    await expect(page).toHaveURL(/\/contents-list-group\/treatments\.html$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Treatments');
    await expect(contentsList(page).locator('[aria-current="page"]')).toHaveText('Treatments');
  });

  test('Long page names stay readable', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/examples/contents-list-long-names.html');
    expect(await noSidewaysScroll(page), 'the page scrolls sideways at 320px').toBe(true);
    const items = await itemLayout(page);
    expect(items.some((i) => i.lineCount > 1), 'expected at least one long name to wrap at 320px').toBe(true);
    for (const item of items) {
      expect(item.right, `"${item.text}" runs off the screen`).toBeLessThanOrEqual(item.viewport);
      expect(new Set(item.lineLefts).size, `"${item.text}" wraps under the dash instead of in line after it`).toBe(1);
      expect(item.indent, `"${item.text}" is not indented past the dash`).toBe(24);
    }
  });
});

test.describe('Contents list: the current page', () => {
  test('The current page cannot be chosen', async ({ page }) => {
    await page.goto('/examples/contents-list-default.html');
    const nav = contentsList(page);
    await expect(nav.getByText('What is AMD?', { exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'What is AMD?' })).toHaveCount(0);
    for (const name of ['Symptoms', 'Getting diagnosed', 'Treatments', 'Living with AMD']) {
      await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(nav.getByRole('link')).toHaveCount(4);
  });

  test('Tell which page I am on without relying on colour', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/getting-diagnosed.html');
    const styles = await page.locator('.nhsw-contents-list__item').evaluateAll((items) => items.map((li) => {
      const el = li.querySelector('a, span');
      const s = getComputedStyle(el);
      return { text: el.textContent.trim(), weight: Number(s.fontWeight), underline: s.textDecorationLine.includes('underline'), link: el.tagName === 'A' };
    }));
    const current = styles.find((s) => s.text === 'Getting diagnosed');
    expect(current.weight, 'the current page is not bold').toBeGreaterThanOrEqual(700);
    expect(current.underline).toBe(false);
    expect(current.link).toBe(false);
    for (const other of styles.filter((s) => s !== current)) {
      expect(other.weight, `"${other.text}" is as bold as the current page`).toBeLessThan(700);
      expect(other.underline, `"${other.text}" is not underlined`).toBe(true);
    }
  });

  test('A screen reader tells me which page I am on', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/symptoms.html');
    const current = contentsList(page).locator('li[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText('Symptoms');
    await expect(contentsList(page).locator('[aria-current]')).toHaveCount(1);
    // In the accessibility tree "Symptoms" is list item text, not a link.
    await expect(contentsList(page)).toMatchAriaSnapshot(`
      - navigation "Pages in this guide":
        - heading "Contents" [level=2]
        - list:
          - listitem:
            - link "What is AMD?"
          - listitem: Symptoms
          - listitem:
            - link "Getting diagnosed"
          - listitem:
            - link "Treatments"
          - listitem:
            - link "Living with AMD"
    `);
  });

  test('No current page shown when the page is not in the group', async ({ page }) => {
    await serveGroup(page);
    for (const url of ['/contents-list-group/overview.html', '/examples/contents-list-no-current.html']) {
      await page.goto(url);
      await expect(contentsList(page).getByRole('link'), url).toHaveText(ENGLISH.map(([, name]) => name));
      await expect(page.locator('[aria-current]'), url).toHaveCount(0);
      await expect(page.locator('.nhsw-contents-list__current'), url).toHaveCount(0);
    }
  });
});

test.describe('Contents list: assistive technology and keyboard', () => {
  test('A screen reader identifies the contents list as page navigation', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/treatments.html');
    await expect(page.getByRole('navigation', { name: 'Pages in this guide' })).toHaveCount(1);
    await expect(contentsList(page).getByRole('heading', { name: 'Contents', level: 2 })).toHaveCount(1);
    // The heading is for screen readers only: it is in the accessibility tree but not seen.
    const box = await contentsList(page).getByRole('heading', { name: 'Contents' }).boundingBox();
    expect(box === null || box.width <= 1 || box.height <= 1, 'the Contents heading is visible on screen').toBe(true);
  });

  test('Use the contents list with only a keyboard', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/what-is-amd.html');
    const reached = [];
    for (let i = 0; i < 20; i += 1) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || !el.closest('.nhsw-contents-list')) return null;
        const s = getComputedStyle(el);
        return { text: el.textContent.trim(), tag: el.tagName, background: s.backgroundColor, borderWidth: s.borderBottomWidth, borderStyle: s.borderBottomStyle, borderColour: s.borderBottomColor, outline: s.outlineStyle };
      });
      if (focused) reached.push(focused);
      else if (reached.length) break;
    }
    expect(reached.map((f) => f.text)).toEqual(['Symptoms', 'Getting diagnosed', 'Treatments', 'Living with AMD']);
    for (const f of reached) {
      expect(f.tag).toBe('A');
      expect(f.background, `"${f.text}" has no yellow focus background`).toBe('rgb(255, 235, 59)');
      expect(f.borderStyle, `"${f.text}" has no focus underline`).toBe('solid');
      expect(parseFloat(f.borderWidth)).toBeGreaterThanOrEqual(4);
      expect(f.borderColour).toBe('rgb(33, 43, 50)');
    }
  });

  test('Use the contents list with only a keyboard: Enter follows the focused link', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/what-is-amd.html');
    await contentsList(page).getByRole('link', { name: 'Treatments' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/contents-list-group\/treatments\.html$/);
  });

  test('Use the contents list at 400% zoom', async ({ page }) => {
    // 400% zoom on a 1280 x 1024 screen gives a 320 x 256 CSS pixel viewport (WCAG 1.4.10).
    await page.setViewportSize({ width: 320, height: 256 });
    await serveGroup(page);
    for (const url of ['/contents-list-group/symptoms.html', '/examples/contents-list-default.html']) {
      await page.goto(url);
      expect(await noSidewaysScroll(page), `${url} scrolls sideways at 400% zoom`).toBe(true);
      for (const item of await itemLayout(page)) {
        expect(item.right, `"${item.text}" runs off the screen`).toBeLessThanOrEqual(item.viewport);
        expect(item.left).toBeGreaterThanOrEqual(0);
      }
      for (const link of await contentsList(page).getByRole('link').all()) {
        await link.click({ trial: true });
      }
    }
  });

  test('Use the contents list in a high contrast mode (emulated forced colours; a person still checks real high contrast)', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/examples/contents-list-default.html');
    const current = page.locator('.nhsw-contents-list__current');
    await expect(current).toBeVisible();
    expect(Number(await current.evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(700);
    const link = contentsList(page).getByRole('link', { name: 'Symptoms' });
    await link.focus();
    const focus = await link.evaluate((el) => ({ style: getComputedStyle(el).borderBottomStyle, width: parseFloat(getComputedStyle(el).borderBottomWidth) }));
    expect(focus.style, 'the focus underline disappears in forced colours').toBe('solid');
    expect(focus.width).toBeGreaterThanOrEqual(4);
  });

  test('the dash is drawn by CSS and is not in the accessibility tree (Chromium)', async ({ page }) => {
    await page.goto('/examples/contents-list-default.html');
    const dashes = await page.locator('.nhsw-contents-list__item').evaluateAll((items) => items.map((li) => getComputedStyle(li, '::before').content));
    for (const dash of dashes) expect(dash).toContain('—');
    expect(await contentsList(page).textContent()).not.toContain('—');
    expect(await contentsList(page).ariaSnapshot()).not.toContain('—');
  });

  test('links lose their underline on hover and change colour', async ({ page }) => {
    await page.goto('/examples/contents-list-no-current.html');
    const link = contentsList(page).getByRole('link', { name: 'Treatments' });
    await link.hover();
    const style = await link.evaluate((el) => ({ line: getComputedStyle(el).textDecorationLine, colour: getComputedStyle(el).color }));
    expect(style.line).toBe('none');
    expect(style.colour).toBe('rgb(124, 40, 85)');
  });

  for (const width of [375, 1280]) {
    test(`links are spaced so 24px targets do not overlap, at ${width}px (WCAG 2.2 SC 2.5.8)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/examples/contents-list-no-current.html');
      const boxes = await contentsList(page).getByRole('link').evaluateAll((links) => links.map((a) => {
        const r = a.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height, centre: r.top + r.height / 2 };
      }));
      for (let i = 1; i < boxes.length; i += 1) {
        expect(boxes[i].centre - boxes[i - 1].centre, `links ${i} and ${i + 1} are closer than 24px`).toBeGreaterThanOrEqual(24);
      }
    });
  }

  test('Text spacing does not cut off page names (WCAG 2.2 SC 1.4.12)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/examples/contents-list-long-names.html');
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
    expect(await noSidewaysScroll(page)).toBe(true);
    const boxes = await page.locator('.nhsw-contents-list__item').evaluateAll((items) => items.map((li) => ({ top: li.getBoundingClientRect().top, bottom: li.getBoundingClientRect().bottom, clipped: li.scrollHeight > li.clientHeight + 1 || li.scrollWidth > li.clientWidth + 1 })));
    for (let i = 0; i < boxes.length; i += 1) {
      expect(boxes[i].clipped, `item ${i + 1} is cut off`).toBe(false);
      if (i) expect(boxes[i].top, `item ${i + 1} overlaps the one before`).toBeGreaterThanOrEqual(boxes[i - 1].bottom);
    }
  });
});

test.describe('Contents list: built-in text and Welsh', () => {
  test('Developer replaces the built-in text', async ({ page }) => {
    await serveGroup(page, { ariaLabel: 'Sections of this guide', visuallyHiddenText: 'In this guide' });
    await page.goto('/contents-list-group/symptoms.html');
    const nav = page.getByRole('navigation', { name: 'Sections of this guide' });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole('heading', { name: 'In this guide', level: 2 })).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: 'Pages in this guide' })).toHaveCount(0);
    await expect(nav.getByRole('heading', { name: 'Contents' })).toHaveCount(0);
  });

  test('Use the contents list on a Welsh page', async ({ page }) => {
    await serveGroup(page);
    await page.goto('/contents-list-group/cy/what-is-amd.html');
    const nav = page.getByRole('navigation', { name: WELSH.ariaLabel });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole('heading', { name: WELSH.visuallyHiddenText, level: 2 })).toHaveCount(1);
    await expect(nav.getByRole('listitem')).toHaveText(WELSH.pages.map(([, name]) => name));
    // Everything a screen reader gets from it, and everything seen in it, is Welsh.
    const tree = await nav.ariaSnapshot();
    for (const english of ['Pages in this guide', 'Contents', 'What is AMD?', 'Symptoms', 'Treatments']) {
      expect(tree, `English "${english}" is left in the accessibility tree`).not.toContain(english);
    }
    // innerText includes the visually hidden heading, which is clipped rather than removed.
    expect((await nav.innerText()).replace(/\s+/g, ' ').trim()).toBe([WELSH.visuallyHiddenText, ...WELSH.pages.map(([, name]) => name)].join(' '));
  });

  test('Long Welsh page names stay readable', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await serveGroup(page);
    await page.goto('/contents-list-group/cy/symptoms.html');
    expect(await noSidewaysScroll(page), 'the Welsh page scrolls sideways at 320px').toBe(true);
    const items = await itemLayout(page);
    const longest = items.find((i) => i.text.startsWith('Byw gydag AMD'));
    expect(longest.lineCount, 'the long Welsh name should wrap at 320px').toBeGreaterThan(1);
    for (const item of items) {
      expect(item.right, `"${item.text}" runs off the screen`).toBeLessThanOrEqual(item.viewport);
      expect(new Set(item.lineLefts).size, `"${item.text}" wraps under the dash`).toBe(1);
    }
  });
});

test.describe('Contents list: safe and predictable for developers', () => {
  test('Page names given as plain text are shown exactly as written', async ({ page }) => {
    await page.route(/\/contents-list-escape\.html$/, (route) => route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: groupPage({ slug: 'what-is-amd', pages: [['what-is-amd', 'What is AMD?'], ['living', 'Living with AMD <b>today</b>']] }),
    }));
    await page.goto('/contents-list-escape.html');
    const link = contentsList(page).getByRole('link');
    await expect(link).toHaveText('Living with AMD <b>today</b>');
    await expect(contentsList(page).locator('b')).toHaveCount(0);
    expect(Number(await link.evaluate((el) => getComputedStyle(el).fontWeight))).toBeLessThan(700);
  });

  test('Developer adds their own identifiers and attributes', async ({ page }) => {
    await serveGroup(page, { id: 'guide-contents', classes: 'app-extra', attributes: { 'data-test': 'cl' } });
    await page.goto('/contents-list-group/symptoms.html');
    const nav = page.locator('nav#guide-contents.nhsw-contents-list.app-extra[data-test="cl"]');
    await expect(nav).toHaveCount(1);
    await expect(contentsList(page)).toHaveAttribute('id', 'guide-contents');
    await expect(contentsList(page).getByRole('link')).toHaveCount(4);
    await expect(contentsList(page).locator('[aria-current="page"]')).toHaveText('Symptoms');
  });

  test('The contents list works without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await serveGroup(page);
    await page.goto('/contents-list-group/symptoms.html');
    await expect(contentsList(page)).toBeVisible();
    await expect(contentsList(page).getByRole('listitem')).toHaveCount(5);
    await expect(contentsList(page).locator('[aria-current="page"]')).toHaveText('Symptoms');
    await contentsList(page).getByRole('link', { name: 'Living with AMD' }).click();
    await expect(page).toHaveURL(/\/contents-list-group\/living-with-amd\.html$/);
    await page.goto('/examples/contents-list-default.html');
    await expect(contentsList(page).getByRole('link')).toHaveCount(4);
    await context.close();
  });
});

test.describe('Contents list: axe (WCAG 2.2 A and AA, including target size)', () => {
  const pages = [
    ['/examples/contents-list-default.html', null],
    ['/examples/contents-list-no-current.html', null],
    ['/examples/contents-list-long-names.html', null],
    ['/components/contents-list.html', null],
    ['/components/contents-list.html', '#tab-variants'],
    ['/components/contents-list.html', '#tab-examples'],
    ['/testing/contents-list.html', null],
  ];

  for (const width of [375, 1280]) {
    for (const [url, tab] of pages) {
      test(`${url}${tab ? ` (${tab})` : ''} at ${width}px has no axe violations`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url);
        if (tab) {
          await page.locator(tab).click();
          await expect(page.locator(tab.replace('#tab-', '#panel-'))).toBeVisible();
        }
        const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`).join('\n');
        expect(results.violations, summary).toEqual([]);
      });
    }
  }

  test('the Welsh group page at 375px has no axe violations', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await serveGroup(page);
    await page.goto('/contents-list-group/cy/treatments.html');
    const results = await new AxeBuilder({ page }).include('.nhsw-contents-list').withTags(AXE_TAGS).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe('Contents list docs page', () => {
  test('has the How to use, Variants and Examples tabs (decided by the requester, 2026-12-21)', async ({ page }) => {
    await page.goto('/components/contents-list.html');
    await expect(page.getByRole('tab')).toHaveText(['How to use', 'Variants', 'Examples']);
  });

  // The Examples wording is a placeholder (content.md, open question 2), so only its heading is checked.
  test('choosing the Examples tab shows its panel, with an "Examples" heading', async ({ page }) => {
    await page.goto('/components/contents-list.html');
    await page.getByRole('tab', { name: 'Examples' }).click();
    const panel = page.locator('#panel-examples');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('heading', { level: 2, name: 'Examples' })).toBeVisible();
    await expect(page.locator('#panel-how-to-use')).toBeHidden();
  });

  test('the overview preview opens the default example page', async ({ page }) => {
    await page.goto('/components/contents-list.html');
    const open = page.locator('#panel-how-to-use a[href$="/examples/contents-list-default.html"]');
    await expect(open).toHaveCount(1);
  });

  test('manual checklist: the "0 of N" label matches the number of checks', async ({ page }) => {
    await page.goto('/testing/contents-list.html');
    const tracker = page.locator('[data-module="nhsw-test-tracker"]');
    const count = await tracker.locator('input[type="checkbox"]').evaluateAll((boxes) => boxes.filter((box) => !box.closest('.nhsw-example-preview')).length);
    expect(count).toBeGreaterThan(0);
    await expect(tracker.locator('[data-tracker-count]')).toHaveText(`0 of ${count} checks complete`);
  });
});
