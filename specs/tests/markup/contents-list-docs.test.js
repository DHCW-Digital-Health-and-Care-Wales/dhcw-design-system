import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

// The contents list docs pages (story ST-001, ui-spec.md "contents-list-docs",
// "example-…", "components-index" and "side-nav"), with wording from content.md.

const root = path.resolve(import.meta.dirname, '../../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const frontMatter = (text) => loadYaml(text.match(/^---\n([\s\S]*?)\n---/)[1]);

const docs = read('preview/components/contents-list.html');
const docsMeta = frontMatter(docs);
const panel = (id) => {
  const start = docs.indexOf(`id="panel-${id}"`);
  const next = docs.indexOf('<div class="nhsw-tabs__panel', start + 1);
  return docs.slice(start, next === -1 ? undefined : next);
};
const headings = (html) => [...html.matchAll(/<h([23]) class="nhsw-h\1"[^>]*>([^<]*)<\/h\1>/g)].map((m) => m[2]);

describe('contents list docs page', () => {
  it('uses the component layout, with the title, intro and updated date from content.md', () => {
    expect(docsMeta.layout).toBe('component');
    expect(docsMeta.title).toBe('Contents list');
    expect(docsMeta.updated).toBe('December 2026');
    expect(docsMeta.intro).toBe('Use a contents list to help users move between a small group of related pages, such as pages about one health condition.');
  });

  it('has the How to use, Variants and Examples tabs, in that order (decided by the requester, 2026-12-21)', () => {
    expect(docsMeta.tabs).toEqual([
      { id: 'how-to-use', label: 'How to use' },
      { id: 'variants', label: 'Variants' },
      { id: 'examples', label: 'Examples' },
    ]);
    const panels = [...docs.matchAll(/<div class="nhsw-tabs__panel[^"]*" id="panel-([a-z-]+)" role="tabpanel" aria-labelledby="tab-([a-z-]+)"/g)];
    expect(panels.map((m) => m[1])).toEqual(['how-to-use', 'variants', 'examples']);
    for (const [, panelId, tabId] of panels) expect(tabId).toBe(panelId);
  });

  it.each(['how-to-use', 'variants', 'examples'])('the %s tab ends with Back to top', (id) => {
    const html = panel(id);
    const body = html.slice(0, html.search(/\n<\/div>(?:\n|$)/)).trimEnd();
    expect(body.endsWith('Back to top</a></p>'), `the ${id} tab does not end with Back to top`).toBe(true);
    expect(body).toContain('<p class="nhsw-body nhsw-back-to-top"><a class="nhsw-link" href="#maincontent">');
  });

  // The Examples wording is a placeholder until the content designer confirms it
  // (content.md, open question 2), so this checks the structure, not the words.
  it('the Examples tab has an "Examples" heading and some guidance, and is hidden until chosen', () => {
    const examples = panel('examples');
    expect(examples).toMatch(/^id="panel-examples"/);
    expect(docs).toMatch(/<div class="nhsw-tabs__panel nhsw-tabs__panel--hidden" id="panel-examples"/);
    expect(headings(examples)[0]).toBe('Examples');
    expect((examples.match(/<p class="nhsw-body">/g) || []).length).toBeGreaterThanOrEqual(1);
  });

  it('How to use has the headings from content.md, in order', () => {
    expect(headings(panel('how-to-use'))).toEqual([
      'When to use a contents list',
      'When not to use a contents list',
      'How to use a contents list',
      'Welsh language',
      'Accessibility',
      'Source',
    ]);
  });

  it('Variants has the headings from content.md, in order', () => {
    expect(headings(panel('variants'))).toEqual([
      'Contents list variants',
      'On a page that is not part of the group',
      'With long page names',
    ]);
  });

  it('tells developers to pass Welsh text for the page names, ariaLabel and visuallyHiddenText', () => {
    expect(panel('how-to-use')).toContain('The built-in text is in English. On Welsh pages, pass Welsh text for the page names and for the <code class="nhsw-inline-code">ariaLabel</code> and <code class="nhsw-inline-code">visuallyHiddenText</code> options.');
  });

  it('credits the NHS digital service manual contents list under Source', () => {
    expect(panel('how-to-use')).toContain('href="https://service-manual.nhs.uk/design-system/components/contents-list"');
  });

  it.each([
    ['how-to-use', 'cl-overview', '/examples/contents-list-default.html'],
    ['variants', 'cl-no-current', '/examples/contents-list-no-current.html'],
    ['variants', 'cl-long-names', '/examples/contents-list-long-names.html'],
  ])('the %s tab has preview %s opening %s, with a code viewer', (tab, id, url) => {
    const html = panel(tab);
    expect(html).toContain(`{% include example-preview.html id="${id}" open_url="${url}"`);
    expect(html).toMatch(new RegExp(`\\{% include code-viewer\\.html id="${id}" html=html_sample njk=njk_sample`));
  });

  it('has no inline styles', () => {
    expect(docs).not.toMatch(/\sstyle="/);
  });
});

describe('contents list example pages', () => {
  it.each([
    ['contents-list-default.html', 'Contents list example'],
    ['contents-list-no-current.html', 'Contents list with no current page example'],
    ['contents-list-long-names.html', 'Contents list with long page names example'],
  ])('%s uses the example layout with the title "%s"', (file, title) => {
    const meta = frontMatter(read(`preview/examples/${file}`));
    expect(meta.layout).toBe('example');
    expect(meta.title).toBe(title);
  });

  it('there are exactly the 3 example pages the spec lists, and no Welsh example page (decided by the requester)', () => {
    const pages = fs.readdirSync(path.join(root, 'preview/examples')).filter((f) => f.startsWith('contents-list')).sort();
    expect(pages).toEqual(['contents-list-default.html', 'contents-list-long-names.html', 'contents-list-no-current.html']);
  });
});

describe('contents list in the docs site navigation', () => {
  it('the side navigation lists Contents list between Checkboxes and Date input', () => {
    const nav = loadYaml(read('preview/_data/side_nav.yml'));
    const titles = nav.map((item) => item.title);
    const at = titles.indexOf('Contents list');
    expect(nav[at].url).toBe('/components/contents-list.html');
    expect(titles[at - 1]).toBe('Checkboxes');
    expect(titles[at + 1]).toBe('Date input');
  });

  it('the components index has a Contents list card straight after Checkboxes, with the intro and a decorative image', () => {
    const index = read('preview/components/index.html');
    const cards = [...index.matchAll(/<li class="nhsw-grid-column-one-third nhsw-card-group__item">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    const titles = cards.map((c) => (c.match(/nhsw-card__title-link"[^>]*>([^<]+)</) || [])[1]);
    const at = titles.indexOf('Contents list');
    expect(at, 'no Contents list card').toBeGreaterThan(-1);
    expect(titles[at - 1]).toBe('Checkboxes');
    const card = cards[at];
    expect(card).toContain("{{ '/components/contents-list.html' | relative_url }}");
    expect(card).toContain('Use a contents list to help users move between a small group of related pages, such as pages about one health condition.');
    expect(card).toMatch(/<img class="nhsw-card__preview-image" src="\{\{ '\/assets\/component-previews\/contents-list\.png' \| relative_url \}\}" alt="">/);
    expect(fs.existsSync(path.join(root, 'preview/assets/component-previews/contents-list.png'))).toBe(true);
  });

  it('the manual testing index links to the contents list checklist', () => {
    expect(read('preview/testing/index.html')).toContain("{{ '/testing/contents-list.html' | relative_url }}");
    expect(fs.existsSync(path.join(root, 'preview/testing/contents-list.html'))).toBe(true);
  });
});
