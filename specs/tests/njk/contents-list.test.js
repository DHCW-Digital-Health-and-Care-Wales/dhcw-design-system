import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';
import { canonicalHtml } from '../support/doc-code-samples.js';
import { spokenText, shownText } from '../support/accessible-text.js';

// nhswContentsList (story ST-001). Each test is named after the story scenario or the
// ui-spec design check it proves, so a failure says which requirement broke.

const projectRoot = path.resolve(import.meta.dirname, '../../..');

let env;
beforeAll(() => {
  env = configure({ noCache: true });
});

function renderHtml(params) {
  return env.renderString('{% from "contents-list/macro.njk" import nhswContentsList %}{{ nhswContentsList(params) }}', { params });
}

function render(params) {
  return new JSDOM(`<body>${renderHtml(params)}</body>`).window.document;
}

const text = (node) => node.textContent.replace(/\s+/g, ' ').trim();

// The background of the story: 5 pages about AMD, in this order.
const PAGES = [
  { text: 'What is AMD?', href: '/amd' },
  { text: 'Symptoms', href: '/amd/symptoms' },
  { text: 'Getting diagnosed', href: '/amd/getting-diagnosed' },
  { text: 'Treatments', href: '/amd/treatments' },
  { text: 'Living with AMD', href: '/amd/living-with-amd' },
];

const onPage = (name) => PAGES.map((p) => (p.text === name ? { ...p, current: true } : { ...p }));

// Welsh test data from content.md (Scenario wording). Drafts, [CY: needs translation].
const WELSH = {
  ariaLabel: 'Tudalennau yn y canllaw hwn',
  visuallyHiddenText: 'Cynnwys',
  items: [
    { text: 'Beth yw AMD?', href: '/cy/amd', current: true },
    { text: 'Symptomau', href: '/cy/amd/symptomau' },
    { text: 'Cael diagnosis', href: '/cy/amd/cael-diagnosis' },
    { text: 'Triniaethau', href: '/cy/amd/triniaethau' },
    { text: 'Byw gydag AMD', href: '/cy/amd/byw-gydag-amd' },
  ],
};

describe('nhswContentsList: the list shows every page in the group, in order', () => {
  it('See every page in the group in order: all 5 pages, in the order given, in one ordered list', () => {
    const doc = render({ items: onPage('Symptoms') });
    const lists = doc.querySelectorAll('nav.nhsw-contents-list ol.nhsw-contents-list__list');
    expect(lists, 'expected exactly one ol.nhsw-contents-list__list inside the nav').toHaveLength(1);
    const items = [...lists[0].children];
    expect(items.every((li) => li.tagName === 'LI' && li.classList.contains('nhsw-contents-list__item'))).toBe(true);
    expect(items.map(text)).toEqual(PAGES.map((p) => p.text));
  });

  it('Go to another page in the group: each other page is a link to the address the developer gave', () => {
    const doc = render({ items: onPage('What is AMD?') });
    const treatments = [...doc.querySelectorAll('a')].find((a) => text(a) === 'Treatments');
    expect(treatments, 'no link named "Treatments"').toBeTruthy();
    expect(treatments.getAttribute('href')).toBe('/amd/treatments');
    expect(treatments.classList.contains('nhsw-contents-list__link')).toBe(true);
  });
});

describe('nhswContentsList: the current page is shown, but not offered as somewhere to go', () => {
  it('The current page cannot be chosen: "What is AMD?" is a span, not a link, and the other 4 are links', () => {
    const doc = render({ items: onPage('What is AMD?') });
    const [first, ...others] = doc.querySelectorAll('li.nhsw-contents-list__item');
    expect(text(first)).toBe('What is AMD?');
    expect(first.querySelector('a'), 'the current page must not be a link').toBeNull();
    expect(first.querySelector('span.nhsw-contents-list__current')).not.toBeNull();
    expect(text(first.querySelector('span.nhsw-contents-list__current'))).toBe('What is AMD?');
    for (const li of others) {
      const links = li.querySelectorAll('a.nhsw-contents-list__link');
      expect(links, `"${text(li)}" should be exactly one link`).toHaveLength(1);
    }
    expect(doc.querySelectorAll('a')).toHaveLength(4);
  });

  it('The current page is not a link even when the developer also gives it an href', () => {
    const doc = render({ items: onPage('Symptoms') });
    expect(doc.querySelector('[href="/amd/symptoms"]')).toBeNull();
  });

  it('A screen reader tells me which page I am on: aria-current="page" is on the current li, and only there', () => {
    const doc = render({ items: onPage('Symptoms') });
    const current = doc.querySelectorAll('[aria-current]');
    expect(current).toHaveLength(1);
    expect(current[0].tagName).toBe('LI');
    expect(current[0].getAttribute('aria-current')).toBe('page');
    expect(text(current[0])).toBe('Symptoms');
  });

  it('Tell which page I am on without relying on colour: the current page is marked by the bold current class and by not being a link', () => {
    const doc = render({ items: onPage('Getting diagnosed') });
    const li = doc.querySelector('li[aria-current="page"]');
    expect(text(li)).toBe('Getting diagnosed');
    expect(li.querySelector('.nhsw-contents-list__current')).not.toBeNull();
    expect(li.querySelector('a')).toBeNull();
  });

  it('No current page shown when the page is not in the group: all 5 are links and nothing has aria-current', () => {
    const doc = render({ items: PAGES });
    expect([...doc.querySelectorAll('a.nhsw-contents-list__link')].map(text)).toEqual(PAGES.map((p) => p.text));
    expect(doc.querySelectorAll('[aria-current]')).toHaveLength(0);
    expect(doc.querySelectorAll('.nhsw-contents-list__current')).toHaveLength(0);
  });
});

describe('nhswContentsList: found and named as page navigation', () => {
  it('A screen reader identifies the contents list as page navigation: a nav named "Pages in this guide" by default', () => {
    const doc = render({ items: onPage('Treatments') });
    const navs = doc.querySelectorAll('nav');
    expect(navs).toHaveLength(1);
    expect(navs[0].classList.contains('nhsw-contents-list')).toBe(true);
    expect(navs[0].getAttribute('aria-label')).toBe('Pages in this guide');
  });

  it('A screen reader identifies the contents list as page navigation: the first child is a visually hidden h2 "Contents"', () => {
    const nav = render({ items: onPage('Treatments') }).querySelector('nav');
    const heading = nav.firstElementChild;
    expect(heading.tagName).toBe('H2');
    expect(heading.classList.contains('nhsw-visually-hidden')).toBe(true);
    expect(text(heading)).toBe('Contents');
  });

  it('leaves out role="navigation", which only repeats the nav element (ui-spec Markup)', () => {
    expect(render({ items: PAGES }).querySelector('nav').hasAttribute('role')).toBe(false);
  });
});

describe('nhswContentsList: developers can change the built-in text, so it works in Welsh', () => {
  it('Developer replaces the built-in text: their navigation name and heading are used instead of the defaults', () => {
    const html = renderHtml({ items: onPage('What is AMD?'), ariaLabel: 'Sections of this guide', visuallyHiddenText: 'In this guide' });
    const doc = new JSDOM(`<body>${html}</body>`).window.document;
    expect(doc.querySelector('nav').getAttribute('aria-label')).toBe('Sections of this guide');
    expect(text(doc.querySelector('h2'))).toBe('In this guide');
    expect(html).not.toContain('Pages in this guide');
    expect(html).not.toMatch(/>\s*Contents\s*</);
  });

  it('Use the contents list on a Welsh page: everything seen and heard is the Welsh the developer passed in', () => {
    const doc = render(WELSH);
    const nav = doc.querySelector('nav');
    expect(nav.getAttribute('aria-label')).toBe(WELSH.ariaLabel);
    expect(text(nav.querySelector('h2'))).toBe(WELSH.visuallyHiddenText);
    expect([...nav.querySelectorAll('li')].map(text)).toEqual(WELSH.items.map((i) => i.text));
    // What screen reader users get from the content, and what sighted users see.
    expect(spokenText(nav)).toBe([WELSH.visuallyHiddenText, ...WELSH.items.map((i) => i.text)].join(' '));
    expect(shownText(nav)).toBe(WELSH.items.map((i) => i.text).join(' '));
  });

  it('Use the contents list on a Welsh page: no English default text is left in it', () => {
    const html = renderHtml(WELSH);
    expect(html).not.toContain('Pages in this guide');
    expect(html).not.toMatch(/\bContents\b/);
    // Every attribute value a person or assistive technology can perceive is Welsh too.
    const doc = new JSDOM(`<body>${html}</body>`).window.document;
    const perceivable = [...doc.querySelectorAll('[aria-label],[title],[alt]')].flatMap((el) => ['aria-label', 'title', 'alt'].map((a) => el.getAttribute(a)).filter(Boolean));
    expect(perceivable).toEqual([WELSH.ariaLabel]);
  });

  it('every visible or spoken string comes from a param, so a service can translate all of it', () => {
    const doc = render({
      ariaLabel: 'PARAM-LABEL',
      visuallyHiddenText: 'PARAM-HEADING',
      items: [{ text: 'PARAM-1', current: true }, { text: 'PARAM-2', href: '#2' }],
    });
    const nav = doc.querySelector('nav');
    expect(spokenText(nav)).toBe('PARAM-HEADING PARAM-1 PARAM-2');
    expect(nav.getAttribute('aria-label')).toBe('PARAM-LABEL');
  });

  it('Built-in strings default to English (content.md content check): "Pages in this guide" and "Contents"', () => {
    const doc = render({ items: PAGES });
    expect(doc.querySelector('nav').getAttribute('aria-label')).toBe('Pages in this guide');
    expect(text(doc.querySelector('h2'))).toBe('Contents');
  });
});

describe('nhswContentsList: safe and predictable for developers', () => {
  it('Page names given as plain text are shown exactly as written: "<b>" in a link stays as characters', () => {
    const doc = render({ items: [{ text: 'What is AMD?', href: '/amd', current: true }, { text: 'Living with AMD <b>today</b>', href: '/amd/living' }] });
    expect(doc.querySelector('b'), 'the page name was output as HTML').toBeNull();
    expect(text(doc.querySelector('a'))).toBe('Living with AMD <b>today</b>');
  });

  it('Page names given as plain text are shown exactly as written: "<b>" in the current page stays as characters', () => {
    const doc = render({ items: [{ text: 'Living with AMD <b>today</b>', current: true }] });
    expect(doc.querySelector('b')).toBeNull();
    expect(text(doc.querySelector('.nhsw-contents-list__current'))).toBe('Living with AMD <b>today</b>');
  });

  it('Page names are always escaped, and html is ignored: an item with only html renders no markup from it', () => {
    const doc = render({ items: [{ html: '<b>today</b>', href: '/amd/today' }, { html: '<i>now</i>', current: true }] });
    expect(doc.querySelector('b')).toBeNull();
    expect(doc.querySelector('i')).toBeNull();
    expect(text(doc.body)).not.toMatch(/today|now/);
  });

  it('built-in text params are escaped too, so they cannot break out of the markup', () => {
    const doc = render({ items: PAGES, ariaLabel: 'Pages" onclick="alert(1)', visuallyHiddenText: '<img src=x>' });
    const nav = doc.querySelector('nav');
    expect(nav.hasAttribute('onclick')).toBe(false);
    expect(nav.getAttribute('aria-label')).toBe('Pages" onclick="alert(1)');
    expect(doc.querySelector('img')).toBeNull();
  });

  it('Developer adds their own identifiers and attributes: id, classes and attributes on the nav', () => {
    const nav = render({ id: 'guide-contents', classes: 'app-extra', attributes: { 'data-test': 'cl' }, items: onPage('What is AMD?') }).querySelector('nav');
    expect(nav.id).toBe('guide-contents');
    expect([...nav.classList]).toEqual(['nhsw-contents-list', 'app-extra']);
    expect(nav.getAttribute('data-test')).toBe('cl');
  });

  it('Developer adds their own identifiers and attributes: classes and attributes on the one page that was given them', () => {
    const items = onPage('What is AMD?');
    items[1] = { ...items[1], classes: 'app-item-extra', attributes: { 'data-test': 'cl-symptoms', lang: 'en' } };
    const lis = [...render({ items }).querySelectorAll('li')];
    expect([...lis[1].classList]).toEqual(['nhsw-contents-list__item', 'app-item-extra']);
    expect(lis[1].getAttribute('data-test')).toBe('cl-symptoms');
    expect(lis[1].getAttribute('lang')).toBe('en');
    for (const li of [lis[0], ...lis.slice(2)]) {
      expect([...li.classList]).toEqual(['nhsw-contents-list__item']);
      expect(li.hasAttribute('data-test')).toBe(false);
    }
  });

  it('Developer adds their own identifiers and attributes: classes and attributes also go on a current page li, which keeps aria-current', () => {
    const items = onPage('What is AMD?');
    items[0] = { ...items[0], classes: 'app-here', attributes: { 'data-test': 'here' } };
    const li = render({ items }).querySelector('li');
    expect(li.classList.contains('app-here')).toBe(true);
    expect(li.getAttribute('data-test')).toBe('here');
    expect(li.getAttribute('aria-current')).toBe('page');
  });

  it('Developer adds their own identifiers and attributes: the contents list still works as described', () => {
    const doc = render({ id: 'guide-contents', classes: 'app-extra', attributes: { 'data-test': 'cl' }, items: onPage('What is AMD?') });
    const nav = doc.querySelector('nav');
    expect(nav.getAttribute('aria-label')).toBe('Pages in this guide');
    expect(text(nav.querySelector('h2.nhsw-visually-hidden'))).toBe('Contents');
    expect(nav.querySelectorAll('li')).toHaveLength(5);
    expect(nav.querySelectorAll('a.nhsw-contents-list__link')).toHaveLength(4);
    expect(nav.querySelector('li[aria-current="page"] .nhsw-contents-list__current')).not.toBeNull();
  });

  it('Nothing is rendered with no items (decided 2026-12-18): an empty items array gives empty output', () => {
    expect(renderHtml({ items: [] }).trim()).toBe('');
  });

  it('Nothing is rendered when items is left out, so there is never an empty navigation landmark', () => {
    expect(renderHtml({ ariaLabel: 'x' }).trim()).toBe('');
  });

  it('More than one item current is not guarded (decided 2026-12-18): each one renders as current', () => {
    const items = PAGES.map((p, i) => ({ ...p, current: i < 2 }));
    const doc = render({ items });
    expect(doc.querySelectorAll('li[aria-current="page"]')).toHaveLength(2);
    expect(doc.querySelectorAll('a')).toHaveLength(3);
  });

  it('A non-current item with no href is not guarded (decided 2026-12-18): it renders as a link with an empty href', () => {
    const doc = render({ items: [{ text: 'What is AMD?', current: true }, { text: 'Symptoms' }] });
    const link = doc.querySelector('a.nhsw-contents-list__link');
    expect(text(link)).toBe('Symptoms');
    expect(link.getAttribute('href')).toBe('');
    expect(doc.body.innerHTML).not.toContain('undefined');
  });
});

describe('nhswContentsList: YAML params and examples', () => {
  const definition = loadYaml(fs.readFileSync(path.join(projectRoot, 'packages/web/src/components/contents-list/contents-list.yaml'), 'utf8'));

  it('documents every param in ui-spec.md, and no html param', () => {
    const names = definition.params.map((p) => p.name).sort();
    expect(names).toEqual(['ariaLabel', 'attributes', 'classes', 'id', 'items', 'visuallyHiddenText'].sort());
    expect(definition.params.find((p) => p.name === 'items').required).toBe(true);
    const itemsDescription = definition.params.find((p) => p.name === 'items').description;
    for (const field of ['text', 'href', 'current', 'classes', 'attributes']) expect(itemsDescription).toContain(field);
    expect(itemsDescription).toMatch(/no html option/i);
  });

  it('Every YAML example renders: each one renders a contents list without errors', () => {
    expect(definition.examples.length).toBeGreaterThanOrEqual(5);
    for (const example of definition.examples) {
      const doc = render(example.data);
      expect(doc.querySelectorAll('nav.nhsw-contents-list'), `example "${example.name}"`).toHaveLength(1);
      expect(doc.querySelectorAll('li').length, `example "${example.name}"`).toBe(example.data.items.length);
    }
  });

  it('has the examples the spec asks for: default, no current page, long page names, custom text and with attributes', () => {
    const names = definition.examples.map((e) => e.name.replace(/[\s-]+/g, ' '));
    expect(names).toEqual(expect.arrayContaining(['default', 'no current page', 'long page names', 'custom text', 'with attributes']));
  });

  // The browser tests run against the example pages. These prove those pages show what
  // the macro renders, so the browser results hold for the macro too.
  it.each([
    ['contents-list-default.html', 'default'],
    ['contents-list-no-current.html', 'no-current-page'],
    ['contents-list-long-names.html', 'long-page-names'],
  ])('example page %s has the same markup as the macro renders for the "%s" example', (file, exampleName) => {
    const page = fs.readFileSync(path.join(projectRoot, 'preview/examples', file), 'utf8').replace(/^---[\s\S]*?---/, '');
    const example = definition.examples.find((e) => e.name === exampleName);
    expect(example, `YAML example ${exampleName} is missing`).toBeTruthy();
    expect(canonicalHtml(page)).toBe(canonicalHtml(renderHtml(example.data)));
  });
});
