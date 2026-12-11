import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';
import { projectRoot, extractExamples, importLinesFor } from '../support/doc-code-samples.js';
import { spokenText, shownText } from '../support/accessible-text.js';

// ST-017: the filter's docs page, its example pages and the date input's new
// "not a date of birth" example follow the spec (ui-spec 3.3, 3.4a, 3.6) and the
// repository's docs rules.

const read = (rel) => fs.readFileSync(path.join(projectRoot, rel), 'utf8');
const docOf = (html) => new JSDOM(`<!DOCTYPE html><body>${html}</body>`).window.document;
const env = configure({ noCache: true });

const DOCS = 'preview/components/filter.html';
const EXAMPLE_PAGES = ['filter-default', 'filter-nothing-applied', 'filter-many-applied', 'filter-start-open', 'filter-one-group'].map((name) => `preview/examples/${name}.html`);
const docsPage = read(DOCS);
const docsExamples = extractExamples(docsPage);

// Every rendered filter: the example pages, and each docs preview, HTML sample and Nunjucks sample.
const RENDERINGS = [
  ...EXAMPLE_PAGES.map((file) => [file, () => read(file)]),
  ...docsExamples.flatMap((example) => [
    [`${DOCS} #${example.id} preview`, () => example.exampleHtml],
    [`${DOCS} #${example.id} HTML tab`, () => example.htmlSample],
    [`${DOCS} #${example.id} Nunjucks tab`, () => env.renderString(`${importLinesFor(docsPage).join('\n')}\n${example.njkSample}`)],
  ]),
];

describe('filter docs and examples', () => {
  it('has a live example on the docs page for each example page', () => {
    expect(docsExamples.length).toBeGreaterThanOrEqual(EXAMPLE_PAGES.length);
  });

  describe.each(RENDERINGS)('%s', (_name, html) => {
    const doc = () => docOf(html());
    const roots = (d) => [...d.querySelectorAll('[data-module="nhsw-filter"]')];

    it('renders a filter whose root is not focusable', () => {
      const all = roots(doc());
      expect(all.length).toBeGreaterThan(0);
      for (const root of all) expect(root.hasAttribute('tabindex')).toBe(false);
    });

    it('renders the toggle hidden and the panel shown, for pages without JavaScript', () => {
      for (const root of roots(doc())) {
        expect(root.querySelector('.nhsw-filter__toggle').hasAttribute('hidden')).toBe(true);
        expect(root.querySelector('.nhsw-filter__title').hasAttribute('hidden')).toBe(false);
        expect(root.querySelector('.nhsw-filter__panel').hasAttribute('hidden')).toBe(false);
      }
    });

    it('sends the form with GET to an address ending in #{id}, with browser validation off', () => {
      for (const root of roots(doc())) {
        const form = root.querySelector('.nhsw-filter__panel form');
        expect(form.getAttribute('method')).toBe('get');
        expect(form.getAttribute('action').endsWith(`#${root.id}`)).toBe(true);
        expect(form.hasAttribute('novalidate')).toBe(true);
      }
    });

    it('says the number of chips in the toggle, and links every chip and Clear filters to #{id}', () => {
      for (const root of roots(doc())) {
        const chips = [...root.querySelectorAll('.nhsw-filter__chip')];
        const toggle = root.querySelector('.nhsw-filter__toggle');
        const clear = root.querySelector('.nhsw-filter__clear');
        if (chips.length === 0) {
          expect(spokenText(toggle)).toBe('Filters');
          expect(shownText(toggle)).toBe('Filters');
          expect(clear.hasAttribute('href')).toBe(false);
          expect(clear.getAttribute('aria-disabled')).toBe('true');
          expect(clear.getAttribute('role')).toBe('link');
          expect(root.querySelector(`#${clear.getAttribute('aria-describedby')}`).textContent).toBe('No filters to clear');
        } else {
          expect(spokenText(toggle)).toBe(chips.length === 1 ? 'Filters, 1 filter applied' : `Filters, ${chips.length} filters applied`);
          expect(shownText(toggle)).toBe(`Filters (${chips.length})`);
          for (const chip of chips) expect(chip.getAttribute('href').endsWith(`#${root.id}`)).toBe(true);
          expect(clear.getAttribute('href').endsWith(`#${root.id}`)).toBe(true);
          expect(clear.hasAttribute('aria-disabled')).toBe(false);
        }
      }
    });

    it('labels every field and uses no placeholders', () => {
      const d = doc();
      for (const root of roots(d)) {
        for (const field of root.querySelectorAll('input:not([type="hidden"]), select')) {
          expect(d.querySelector(`label[for="${field.id}"]`), `label for #${field.id}`).not.toBeNull();
          expect(field.hasAttribute('placeholder')).toBe(false);
        }
      }
    });

    it('offers no specific dates ("The example pages don\'t offer specific dates")', () => {
      for (const root of roots(doc())) {
        expect(root.querySelector('.nhsw-date-input')).toBeNull();
        expect(root.textContent).not.toContain('Choose specific dates');
      }
    });
  });

  it('offers the date range presets only on the default example', () => {
    const d = docOf(read('preview/examples/filter-default.html'));
    const legend = [...d.querySelectorAll('legend')].find((l) => l.textContent.trim() === 'Date range');
    const options = [...legend.closest('fieldset').querySelectorAll('.nhsw-radios__label')].map((l) => l.textContent.trim());
    expect(options).toEqual(['All', 'Last 3 months', 'Last 6 months', 'Last 9 months', 'Last 12 months']);
  });

  it('starts open on the start-open example and closed on the others', () => {
    for (const file of EXAMPLE_PAGES) {
      const root = docOf(read(file)).querySelector('[data-module="nhsw-filter"]');
      expect(root.getAttribute('data-open'), file).toBe(file.endsWith('filter-start-open.html') ? 'true' : 'false');
    }
  });

  it('has no inline styles on the new pages', () => {
    for (const file of [DOCS, ...EXAMPLE_PAGES, 'preview/examples/date-input-not-date-of-birth.html']) {
      expect(read(file), file).not.toMatch(/\sstyle="/);
    }
  });

  it('writes no "undefined" into the Nunjucks code samples that services copy', () => {
    for (const example of docsExamples) {
      expect(example.njkSample, `#${example.id}`).not.toMatch(/\bundefined\b/);
    }
  });
});

describe('date input docs: dates that are not a date of birth (A11Y-1)', () => {
  const page = read('preview/components/date-input.html');
  const examples = extractExamples(page);
  const autocompleteOf = (html) => [...docOf(html).querySelectorAll('.nhsw-date-input__input')].map((input) => input.getAttribute('autocomplete'));

  it('shows a date with autocomplete "off" in the preview, both code tabs and the example page', () => {
    const example = examples.find((item) => /autocomplete="off"/.test(item.exampleHtml));
    expect(example, 'a live example with autocomplete="off"').toBeDefined();
    expect(autocompleteOf(example.exampleHtml)).toEqual(['off', 'off', 'off']);
    expect(autocompleteOf(example.htmlSample)).toEqual(['off', 'off', 'off']);
    expect(example.njkSample).toMatch(/autocomplete:\s*"off"/);
    expect(autocompleteOf(env.renderString(`${importLinesFor(page).join('\n')}\n${example.njkSample}`))).toEqual(['off', 'off', 'off']);
    expect(autocompleteOf(read('preview/examples/date-input-not-date-of-birth.html'))).toEqual(['off', 'off', 'off']);
  });

  it('keeps the date of birth examples on bday-day, bday-month and bday-year', () => {
    const dob = examples.filter((item) => /bday-day/.test(item.exampleHtml));
    expect(dob.length).toBeGreaterThan(0);
    for (const example of dob) expect(autocompleteOf(example.exampleHtml)).toEqual(['bday-day', 'bday-month', 'bday-year']);
  });
});
