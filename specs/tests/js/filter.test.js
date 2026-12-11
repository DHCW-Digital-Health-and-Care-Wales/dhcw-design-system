import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest';
import { configure } from '../../../packages/web/src/nunjucks.config.js';
import { runScript } from '../support/load-script.js';

// ST-017: the nhsw-filter behaviour in nhsw-behaviours.js, against ui-spec 3.7 and 3.11.
// The fixture markup is rendered by the real nhswFilter macro, so these tests use the
// markup a service would. Lifecycle (initAll / destroy) cases are in
// behaviours-lifecycle.test.js.

const BUILDS = [
  ['source', 'packages/web/src/js/nhsw-behaviours.js'],
  ['minified', 'packages/web/dist/nhsw-behaviours.min.js'],
];

const ID = 'test-filter';
let env;

const TEST_SET = (checked = ['ecg']) => ({
  type: 'checkboxes',
  column: 1,
  params: {
    idPrefix: 'test-set',
    name: 'test-set',
    fieldset: { legend: { text: 'Test set' } },
    items: ['Biochemistry', 'ECG', 'Haematology'].map((text) => ({ text, value: text.toLowerCase(), checked: checked.includes(text.toLowerCase()) })),
  },
});
const SEARCH = { type: 'search', column: 1, params: { id: 'search', name: 'search', label: { text: 'Search test results' } } };
const DATES = (endError) => ({
  type: 'radios',
  column: 2,
  params: {
    idPrefix: 'date',
    name: 'date',
    fieldset: { legend: { text: 'Date range' } },
    items: [
      { value: 'all', text: 'All', checked: !endError },
      { value: '3m', text: 'Last 3 months' },
      {
        value: 'specific',
        text: 'Choose specific dates',
        checked: !!endError,
        conditional: {
          dateRange: {
            start: { id: 'date-start', namePrefix: 'date-start', fieldset: { legend: { text: 'Start date' } } },
            end: { id: 'date-end', namePrefix: 'date-end', fieldset: { legend: { text: 'End date' } }, ...(endError ? { errorMessage: { text: endError } } : {}) },
          },
        },
      },
    ],
  },
});

function filterHtml(extra = {}) {
  const params = {
    id: ID,
    action: '/test-results',
    clearHref: '/test-results',
    applied: [{ text: 'ECG', removeHref: '/test-results' }],
    groups: [SEARCH, TEST_SET(), DATES()],
    ...extra,
  };
  return env.renderString('{% from "filter/macro.njk" import nhswFilter %}{{ nhswFilter(params) }}', { params });
}

const nextFrame = () => new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
const twoFrames = async () => { await nextFrame(); await nextFrame(); };

beforeAll(async () => {
  env = configure({ noCache: true });
  // The #{id} focus waits for the window's load event when the document is still loading,
  // as after a real reload. Start from a loaded document, as a page is by the time it is used.
  if (document.readyState !== 'complete') await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
});

describe.each(BUILDS)('nhsw-filter behaviour (%s)', (label, SCRIPT) => {
  const byId = (id) => document.getElementById(id);
  const toggle = (id = ID) => byId(`${id}-toggle`);
  const panel = (id = ID) => byId(`${id}-panel`);
  const title = (root = byId(ID)) => root.querySelector('.nhsw-filter__title');

  function load(html) {
    document.body.innerHTML = html;
    runScript(SCRIPT);
  }

  afterEach(() => {
    if (window.NhswBehaviours) window.NhswBehaviours.destroy();
    document.body.innerHTML = '';
    window.history.replaceState(null, '', window.location.pathname);
    vi.restoreAllMocks();
  });

  describe('when the page loads ("The filters start closed")', () => {
    it('shows the toggle, hides the plain-text title and closes the panel', () => {
      load(filterHtml());
      expect(toggle().hidden).toBe(false);
      expect(title().hidden).toBe(true);
      expect(panel().hidden).toBe(true);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
    });

    it('starts open when the service chose open: true ("A service can start with the filters open")', () => {
      load(filterHtml({ open: true }));
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
    });

    it('stays open when the panel holds an error, whatever open says ("the filters stay open with my choices still in them")', () => {
      load(filterHtml({ groups: [TEST_SET(), DATES('End date must be the same as or after the start date')] }));
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
    });

    it('does not make the root focusable', () => {
      load(filterHtml());
      expect(byId(ID).hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('the toggle ("A screen reader tells me whether the filters are open")', () => {
    it('opens and closes the panel and says so with aria-expanded each time', () => {
      load(filterHtml());
      toggle().click();
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      toggle().click();
      expect(panel().hidden).toBe(true);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      toggle().click();
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
    });

    it('does not submit the form or change the address ("Choosing filters does not change the results before I apply them")', () => {
      load(filterHtml());
      const submitted = vi.fn((event) => event.preventDefault());
      panel().querySelector('form').addEventListener('submit', submitted);
      const before = window.location.href;
      const historyLength = window.history.length;
      toggle().click();
      byId('test-set-3').click();
      toggle().click();
      expect(submitted).not.toHaveBeenCalled();
      expect(window.location.href).toBe(before);
      expect(window.history.length).toBe(historyLength);
    });

    it('does not change the toggle\'s words when opened or closed', () => {
      load(filterHtml());
      const words = toggle().textContent;
      toggle().click();
      expect(toggle().textContent).toBe(words);
    });

    it('keeps focus on the toggle', () => {
      load(filterHtml());
      toggle().focus();
      toggle().click();
      expect(document.activeElement).toBe(toggle());
    });

    it('is not closed by Escape (the panel is not a dialog)', () => {
      load(filterHtml({ open: true }));
      byId('search').focus();
      byId('search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(panel().hidden).toBe(false);
    });
  });

  describe('closing discards changes that were not applied ("Closing the filters without applying discards my changes")', () => {
    it('puts every field back to the applied set', () => {
      load(filterHtml());
      toggle().click();
      byId('test-set-3').click();
      byId('test-set-2').click();
      byId('search').value = 'potassium';
      byId('date-2').click();

      toggle().click();
      toggle().click();

      expect(byId('test-set-2').checked).toBe(true);
      expect(byId('test-set-3').checked).toBe(false);
      expect(byId('search').value).toBe('');
      expect(byId('date-1').checked).toBe(true);
      expect(byId('date-2').checked).toBe(false);
    });

    it('closes the specific dates reveal again when its radio is reset', () => {
      load(filterHtml());
      toggle().click();
      const specific = byId('date-3');
      const reveal = byId(specific.getAttribute('data-aria-controls'));
      specific.click();
      expect(reveal.classList.contains('nhsw-radios__conditional--hidden')).toBe(false);

      toggle().click();

      expect(specific.checked).toBe(false);
      expect(reveal.classList.contains('nhsw-radios__conditional--hidden')).toBe(true);
    });
  });

  describe('focus after a reload to #{id} (ui-spec 3.7)', () => {
    it('moves focus to the toggle when the address ends in #{id} ("Focus is on the toggle after removing a filter")', async () => {
      window.history.replaceState(null, '', `?test-set=ecg#${ID}`);
      load(filterHtml());
      await twoFrames();
      expect(document.activeElement).toBe(toggle());
    });

    it('leaves focus alone for any other fragment', async () => {
      window.history.replaceState(null, '', '#maincontent');
      load(filterHtml());
      await twoFrames();
      expect(document.activeElement).not.toBe(toggle());
    });

    it('leaves focus with an error summary on the page ("A screen reader tells me about a date problem")', async () => {
      window.history.replaceState(null, '', `?date=specific#${ID}`);
      load(
        '<div class="nhsw-error-summary" data-module="nhsw-error-summary" tabindex="-1"><h2 class="nhsw-error-summary__title">There is a problem</h2><ul><li><a href="#date-end-day">End date must be the same as or after the start date</a></li></ul></div>' +
        filterHtml({ groups: [TEST_SET(), DATES('End date must be the same as or after the start date')] }),
      );
      await twoFrames();
      expect(document.activeElement).not.toBe(toggle());
    });
  });

  describe('several filters on one page', () => {
    it('opens and closes each one on its own', () => {
      load(filterHtml() + filterHtml({ id: 'other-filter', groups: [{ ...SEARCH, params: { ...SEARCH.params, id: 'other-search', name: 'other-search' } }] }));
      toggle('other-filter').click();
      expect(panel('other-filter').hidden).toBe(false);
      expect(panel().hidden).toBe(true);
    });
  });

  describe('no markup, no effect', () => {
    it('runs without error on a page with no filter', () => {
      expect(() => load('<p>No filters here</p>')).not.toThrow();
    });

    it('leaves a filter with no toggle or panel as it is', () => {
      const broken = `<div class="nhsw-filter" id="${ID}" data-module="nhsw-filter" data-open="false"><p class="nhsw-filter__title">Filters</p></div>`;
      expect(() => load(broken)).not.toThrow();
      expect(title().hidden).toBe(false);
    });
  });
});
