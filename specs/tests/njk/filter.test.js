import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';
import { spokenText, shownText } from '../support/accessible-text.js';

// ST-017: nhswFilter macro. Written from story.feature, ui-spec.md 3.2, 3.3, 3.4a, 3.5
// and a11y-review.md, not from the macro's code. Strings are the English defaults in
// content.md 4.0.

const ID = 'test-filter';

const SEARCH = { type: 'search', column: 1, params: { id: 'search', name: 'search', label: { text: 'Search test results' } } };
const TEST_SET = {
  type: 'checkboxes',
  column: 1,
  params: {
    idPrefix: 'test-set',
    name: 'test-set',
    fieldset: { legend: { text: 'Test set' } },
    hint: { text: 'Select all that apply' },
    items: ['Biochemistry', 'ECG', 'Haematology', 'Microbiology', 'Radiology'].map((text) => ({ text, value: text.toLowerCase() })),
  },
};
const STATUS = {
  type: 'select',
  column: 2,
  params: {
    id: 'status',
    name: 'status',
    label: { text: 'Status' },
    items: [{ value: '', text: 'Any status' }, { value: 'final', text: 'Final' }, { value: 'preliminary', text: 'Preliminary' }],
  },
};
const DATE_RANGE = {
  type: 'radios',
  column: 3,
  params: {
    idPrefix: 'date',
    name: 'date',
    fieldset: { legend: { text: 'Date range' } },
    items: [
      { value: '', text: 'All', checked: true },
      { value: '3m', text: 'Last 3 months' },
      { value: '6m', text: 'Last 6 months' },
      { value: '9m', text: 'Last 9 months' },
      { value: '12m', text: 'Last 12 months' },
    ],
  },
};
const GROUPS = [SEARCH, TEST_SET, STATUS, DATE_RANGE];

const chip = (text, extra = {}) => ({ text, removeHref: `?without=${encodeURIComponent(text)}`, ...extra });

let env;
function render(params) {
  return env.renderString('{% from "filter/macro.njk" import nhswFilter %}{{ nhswFilter(params) }}', { params });
}
function dom(params) {
  return new JSDOM(`<!DOCTYPE html><body>${render(params)}</body>`).window.document;
}
function base(extra = {}) {
  return { id: ID, action: '/patients/123/test-results', groups: GROUPS, ...extra };
}
const visibleText = (el) => el.textContent.replace(/\s+/g, ' ').trim();

beforeAll(() => {
  env = configure({ noCache: true });
});

describe('nhswFilter: root and toggle (ui-spec 3.3)', () => {
  it('renders the root with its id, the nhsw-filter module and no tabindex (the root is not focusable)', () => {
    const root = dom(base()).getElementById(ID);
    expect(root.classList.contains('nhsw-filter')).toBe(true);
    expect(root.getAttribute('data-module')).toBe('nhsw-filter');
    expect(root.hasAttribute('tabindex')).toBe(false);
  });

  it('starts closed by default and open when the service passes open: true ("The filters start closed", "A service can start with the filters open")', () => {
    expect(dom(base()).getElementById(ID).getAttribute('data-open')).toBe('false');
    expect(dom(base({ open: true })).getElementById(ID).getAttribute('data-open')).toBe('true');
  });

  it('renders the toggle as a hidden disclosure button that controls the panel', () => {
    const doc = dom(base());
    const toggle = doc.getElementById(`${ID}-toggle`);
    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle.getAttribute('type')).toBe('button');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(`${ID}-panel`);
    expect(toggle.hasAttribute('hidden')).toBe(true);
    expect(doc.getElementById(`${ID}-panel`)).not.toBeNull();
  });

  it('renders the same words as plain text for pages without JavaScript', () => {
    const title = dom(base({ applied: [chip('ECG')] })).querySelector('.nhsw-filter__title');
    expect(title.tagName).toBe('P');
    expect(title.hasAttribute('hidden')).toBe(false);
    expect(shownText(title)).toBe('Filters (1)');
    expect(spokenText(title)).toBe('Filters, 1 filter applied');
  });

  it('names the toggle "Filters, 3 filters applied" with the visible count hidden from screen readers ("A screen reader tells me how many filters are applied")', () => {
    const toggle = dom(base({ applied: [chip('ECG'), chip('Haematology'), chip('Last 3 months')] })).getElementById(`${ID}-toggle`);
    expect(spokenText(toggle)).toBe('Filters, 3 filters applied');
    expect(shownText(toggle)).toBe('Filters (3)');
    expect(spokenText(toggle)).not.toContain('(3)');
  });

  it('uses the singular for one filter ("I can see that 1 filter is applied")', () => {
    const toggle = dom(base({ applied: [chip('ECG')] })).getElementById(`${ID}-toggle`);
    expect(spokenText(toggle)).toBe('Filters, 1 filter applied');
    expect(shownText(toggle)).toBe('Filters (1)');
  });

  it('shows no count when nothing is applied ("With nothing applied there is nothing to remove")', () => {
    const toggle = dom(base()).getElementById(`${ID}-toggle`);
    expect(shownText(toggle)).toBe('Filters');
    expect(spokenText(toggle)).toBe('Filters');
  });

  it('marks the filter icons as decorative', () => {
    const icons = dom(base({ applied: [chip('ECG')] })).querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(icon.getAttribute('focusable')).toBe('false');
    }
  });
});

describe('nhswFilter: applied filters as chips (ui-spec 3.3, "Every applied filter is always visible")', () => {
  it('renders no chip list when nothing is applied', () => {
    const doc = dom(base());
    expect(doc.querySelector('.nhsw-filter__chips')).toBeNull();
    expect(doc.getElementById(`${ID}-applied-label`)).toBeNull();
  });

  it('names the chip list "Applied filters" from a hidden paragraph, so it is read once (A11Y-4)', () => {
    const doc = dom(base({ applied: [chip('ECG')] }));
    const list = doc.querySelector('ul.nhsw-filter__chips');
    const label = doc.getElementById(list.getAttribute('aria-labelledby'));
    expect(label.textContent).toBe('Applied filters');
    expect(label.hasAttribute('hidden')).toBe(true);
  });

  it('renders each chip as one link to its removeHref, ending in #{id}', () => {
    const links = dom(base({ applied: [chip('ECG'), chip('Haematology')] })).querySelectorAll('.nhsw-filter__chips a.nhsw-filter__chip');
    expect([...links].map((a) => a.getAttribute('href'))).toEqual([`?without=ECG#${ID}`, `?without=Haematology#${ID}`]);
  });

  it('names each chip "Remove filter: {filter}" and hides the visible text from screen readers so it is not read twice ("Each remove control says what it removes")', () => {
    const link = dom(base({ applied: [chip('ECG')] })).querySelector('.nhsw-filter__chip');
    expect(spokenText(link)).toBe('Remove filter: ECG');
    const visible = link.querySelector('.nhsw-filter__chip-text');
    expect(visible.textContent).toBe('ECG');
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    expect(link.hasAttribute('aria-label')).toBe(false);
  });

  it('lets a chip say what it removes in its own words ("Remove search: potassium")', () => {
    const doc = dom(base({ applied: [chip('ECG'), chip('Search: potassium', { removeText: 'Remove search: potassium' })] }));
    const names = [...doc.querySelectorAll('.nhsw-filter__chip')].map(spokenText);
    expect(names).toEqual(['Remove filter: ECG', 'Remove search: potassium']);
  });

  it('names a chip "Remove filter: {filter}" by default when neither the chip nor the service gives remove text', () => {
    const doc = dom(base({ removeText: '', applied: [chip('ECG')] }));
    expect(spokenText(doc.querySelector('.nhsw-filter__chip'))).toBe('Remove filter: ECG');
  });

  it('names a chip by its own text when there is no remove text in the page\'s language, so it is never nameless or English (D6, the person\'s decision)', () => {
    const doc = dom({ id: ID, action: '', lang: 'cy', toggleText: '[CY] Hidlwyr', applyText: '[CY] apply', clearText: '[CY] clear', groups: GROUPS.slice(0, 1), applied: [chip('[CY] ECG')] });
    const link = doc.querySelector('.nhsw-filter__chip');
    expect(spokenText(link)).toBe('[CY] ECG');
    expect(link.textContent).not.toContain('Remove filter');
  });

  it('never uses the tag class for a chip (tags must not be links)', () => {
    expect(render(base({ applied: [chip('ECG')] }))).not.toContain('nhsw-tag');
  });

  it('shows all 8 applied filters in full, never summarised ("Many applied filters are all visible")', () => {
    const names = ['Biochemistry', 'ECG', 'Haematology', 'Microbiology', 'Radiology', 'Status: Final', 'Last 12 months', 'Search: full blood count'];
    const doc = dom(base({ applied: names.map((n) => chip(n)) }));
    expect([...doc.querySelectorAll('.nhsw-filter__chip-text')].map((s) => s.textContent)).toEqual(names);
    expect(doc.body.textContent).not.toMatch(/\+\s*\d+\s*more|…/);
  });

  it('keeps a long chip text whole ("none of them is hidden, cut off or summarised")', () => {
    const long = 'Search: ' + 'erythrocyte sedimentation rate and C-reactive protein '.repeat(4).trim();
    expect(dom(base({ applied: [chip(long)] })).querySelector('.nhsw-filter__chip-text').textContent).toBe(long);
  });

  it('shows a date range chip as the service words it ("A custom date range is shown without ambiguity")', () => {
    const doc = dom(base({ applied: [chip('4 March 2026 to 3 April 2026')] }));
    expect(doc.querySelector('.nhsw-filter__chip-text').textContent).toBe('4 March 2026 to 3 April 2026');
  });

  it('escapes chip text and links given by the service', () => {
    const html = render(base({ applied: [{ text: '<img src=x onerror=alert(1)>', removeHref: '"><script>x</script>' }] }));
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<script>x');
  });
});

describe('nhswFilter: Clear filters is always shown (ui-spec 3.4a)', () => {
  it('is a link to clearHref#{id} when filters are applied', () => {
    const clear = dom(base({ applied: [chip('ECG')], clearHref: '/patients/123/test-results' })).querySelector('.nhsw-filter__clear');
    expect(clear.tagName).toBe('A');
    expect(clear.getAttribute('href')).toBe(`/patients/123/test-results#${ID}`);
    expect(clear.textContent.trim()).toBe('Clear filters');
    expect(clear.hasAttribute('aria-disabled')).toBe(false);
    expect(clear.classList.contains('nhsw-filter__clear--unavailable')).toBe(false);
  });

  it('with nothing applied is shown, with role link, aria-disabled and no href ("With nothing applied the way to clear filters is shown but unavailable")', () => {
    const clear = dom(base()).querySelector('.nhsw-filter__clear');
    expect(clear.textContent.trim()).toBe('Clear filters');
    expect(clear.hasAttribute('href')).toBe(false);
    expect(clear.getAttribute('role')).toBe('link');
    expect(clear.getAttribute('aria-disabled')).toBe('true');
    expect(clear.hasAttribute('tabindex')).toBe(false);
    expect(clear.classList.contains('nhsw-filter__clear--unavailable')).toBe(true);
  });

  it('with nothing applied never has an href, even when the service passes clearHref ("Trying to clear with nothing applied does nothing")', () => {
    const clear = dom(base({ applied: [], clearHref: '/patients/123/test-results' })).querySelector('.nhsw-filter__clear');
    expect(clear.hasAttribute('href')).toBe(false);
  });

  it('is described by the reason "No filters to clear", kept in the page for browse mode ("A screen reader tells me clearing is unavailable when nothing is applied")', () => {
    const doc = dom(base());
    const clear = doc.querySelector('.nhsw-filter__clear');
    const reason = doc.getElementById(clear.getAttribute('aria-describedby'));
    expect(reason.textContent).toBe('No filters to clear');
    expect(reason.hasAttribute('hidden')).toBe(false);
    expect(reason.classList.contains('nhsw-visually-hidden')).toBe(true);
  });

  it('is outside the form, so it never submits unapplied choices ("Removing a filter discards other changes I had not applied")', () => {
    const doc = dom(base({ applied: [chip('ECG')], clearHref: '?' }));
    expect(doc.querySelector('form .nhsw-filter__clear')).toBeNull();
    expect(doc.querySelector('form .nhsw-filter__chip')).toBeNull();
  });
});

describe('nhswFilter: the panel form (ui-spec 3.3, 3.7)', () => {
  it('is a GET form to action#{id} with browser validation off', () => {
    const form = dom(base()).querySelector(`#${ID}-panel form`);
    expect(form.getAttribute('method')).toBe('get');
    expect(form.getAttribute('action')).toBe(`/patients/123/test-results#${ID}`);
    expect(form.hasAttribute('novalidate')).toBe(true);
  });

  it('has a secondary "Apply filters" submit button with double-click prevention ("Applying twice with no change has no further effect")', () => {
    const button = dom(base()).querySelector(`#${ID}-panel form button[type="submit"]`);
    expect(button.textContent.trim()).toBe('Apply filters');
    expect(button.classList.contains('nhsw-button--secondary')).toBe(true);
    expect(button.getAttribute('data-prevent-double-click')).toBe('true');
  });

  it('keeps the chosen options of the applied set as the fields\' defaults ("My applied filters are already chosen when I open the filters again")', () => {
    const groups = [
      { ...TEST_SET, params: { ...TEST_SET.params, items: TEST_SET.params.items.map((i) => ({ ...i, checked: i.value === 'ecg' })) } },
      { ...DATE_RANGE, params: { ...DATE_RANGE.params, items: DATE_RANGE.params.items.map((i) => ({ ...i, checked: i.value === '3m' })) } },
    ];
    const doc = dom(base({ groups }));
    expect(doc.querySelector('input[name="test-set"][value="ecg"]').hasAttribute('checked')).toBe(true);
    expect(doc.querySelector('input[name="date"][value="3m"]').hasAttribute('checked')).toBe(true);
    expect(doc.querySelectorAll('input[checked]')).toHaveLength(2);
  });

  it('sends the applied set back in a hidden field named {id}-applied when the service gives appliedState (ui-spec 3.9)', () => {
    const hidden = dom(base({ appliedState: 'test-set=ecg' })).querySelector(`form input[name="${ID}-applied"]`);
    expect(hidden.getAttribute('type')).toBe('hidden');
    expect(hidden.getAttribute('value')).toBe('test-set=ecg');
  });

  it('marks the root for focus on start only when the service asks (focusToggle)', () => {
    expect(dom(base()).getElementById(ID).getAttribute('data-focus-toggle')).not.toBe('true');
    expect(dom(base({ focusToggle: true })).getElementById(ID).getAttribute('data-focus-toggle')).toBe('true');
  });
});

describe('nhswFilter: group types (ui-spec 3.2)', () => {
  it('renders small checkboxes with a label-sized legend', () => {
    const doc = dom(base());
    const checkboxes = doc.querySelector('.nhsw-checkboxes');
    expect(checkboxes.classList.contains('nhsw-checkboxes--small')).toBe(true);
    const legend = checkboxes.closest('fieldset').querySelector('legend');
    expect(legend.textContent.trim()).toBe('Test set');
    expect(legend.classList.contains('nhsw-label')).toBe(true);
    expect(legend.classList.contains('nhsw-h2')).toBe(false);
  });

  it('renders small radios with a label-sized legend', () => {
    const radios = dom(base()).querySelector('.nhsw-radios');
    expect(radios.classList.contains('nhsw-radios--small')).toBe(true);
    expect(radios.closest('fieldset').querySelector('legend').classList.contains('nhsw-label')).toBe(true);
  });

  it('lets a service replace the small size with its own classes', () => {
    const groups = [{ ...DATE_RANGE, params: { ...DATE_RANGE.params, classes: 'nhsw-radios--inline' } }];
    const radios = dom(base({ groups })).querySelector('.nhsw-radios');
    expect(radios.classList.contains('nhsw-radios--inline')).toBe(true);
    expect(radios.classList.contains('nhsw-radios--small')).toBe(false);
  });

  it('renders the search as a full-width text input with spellcheck and autocomplete off, with a visible label ("The search looks through the results, not the list of options")', () => {
    const doc = dom(base());
    const input = doc.getElementById('search');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.classList.contains('nhsw-input--full')).toBe(true);
    expect(input.getAttribute('spellcheck')).toBe('true');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.hasAttribute('list')).toBe(false);
    expect(input.getAttribute('role')).not.toBe('combobox');
    expect(doc.querySelector('label[for="search"]').textContent.trim()).toBe('Search test results');
  });

  it('renders one search at most', () => {
    const second = { type: 'search', column: 2, params: { id: 'search-2', name: 'search-2', label: { text: 'Second search' } } };
    const doc = dom(base({ groups: [SEARCH, second] }));
    expect(doc.querySelectorAll('input[type="text"]')).toHaveLength(1);
    expect(doc.getElementById('search-2')).toBeNull();
  });

  it('renders the status as the design system\'s own select, with no width class', () => {
    const select = dom(base()).getElementById('status');
    expect(select.tagName).toBe('SELECT');
    expect(select.className).toBe('nhsw-select');
    expect([...select.options].map((o) => o.textContent)).toEqual(['Any status', 'Final', 'Preliminary']);
  });

  it('gives every group and field a visible name and no placeholder ("Every group and field has a visible name")', () => {
    const doc = dom(base());
    for (const field of doc.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), select')) {
      expect(doc.querySelector(`label[for="${field.id}"]`), `label for #${field.id}`).not.toBeNull();
      expect(field.hasAttribute('placeholder')).toBe(false);
    }
    for (const fieldset of doc.querySelectorAll('fieldset')) {
      expect(fieldset.querySelector('legend').textContent.trim()).not.toBe('');
    }
  });

  it('renders only the groups the service gives, with its own wording ("A service uses its own groups, options and wording")', () => {
    const groups = [
      { type: 'checkboxes', params: { idPrefix: 'ward', name: 'ward', fieldset: { legend: { text: 'Ward' } }, items: [{ text: 'Ward 1', value: 'ward-1' }, { text: 'Ward 2', value: 'ward-2' }] } },
      { type: 'select', params: { id: 'consultant', name: 'consultant', label: { text: 'Consultant' }, items: [{ value: '', text: 'Any consultant' }, { value: 'a', text: 'Dr A Example' }] } },
    ];
    const doc = dom(base({ groups }));
    expect([...doc.querySelectorAll('legend, label.nhsw-label:not(.nhsw-checkboxes__label)')].map(visibleText)).toEqual(['Ward', 'Consultant']);
    expect(doc.body.textContent).not.toMatch(/Test set|Status|Date range/);
  });

  it('renders only a radio group when that is all the service gives, with no search ("A service uses only some group types")', () => {
    const doc = dom(base({ groups: [{ ...DATE_RANGE, column: 1 }] }));
    expect(doc.querySelectorAll('fieldset')).toHaveLength(1);
    expect(doc.querySelector('input[type="text"], input[type="search"]')).toBeNull();
  });
});

describe('nhswFilter: columns (ui-spec 3.4)', () => {
  const groupsIn = (doc) => [...doc.querySelectorAll('.nhsw-filter__column')].map((col) => [...col.querySelectorAll('legend, label.nhsw-label:not(.nhsw-checkboxes__label):not(.nhsw-radios__label)')].map(visibleText));

  it('puts each group in the column the service gives, in DOM order column 1, 2, 3', () => {
    expect(groupsIn(dom(base()))).toEqual([['Search test results', 'Test set'], ['Status'], ['Date range']]);
  });

  it('puts group n in column ((n - 1) mod 3) + 1 when no column is given', () => {
    const groups = GROUPS.map(({ column, ...rest }) => rest);
    expect(groupsIn(dom(base({ groups })))).toEqual([['Search test results', 'Date range'], ['Test set'], ['Status']]);
  });

  it('does not render empty columns', () => {
    const doc = dom(base({ groups: [{ ...DATE_RANGE, column: 1 }] }));
    expect(doc.querySelectorAll('.nhsw-filter__column')).toHaveLength(1);
  });

  it('caps the columns with maxColumns', () => {
    const one = dom(base({ maxColumns: 1 })).querySelector('.nhsw-filter__columns');
    const two = dom(base({ maxColumns: 2 })).querySelector('.nhsw-filter__columns');
    const three = dom(base()).querySelector('.nhsw-filter__columns');
    expect(one.classList.contains('nhsw-filter__columns--max-1')).toBe(true);
    expect(two.classList.contains('nhsw-filter__columns--max-2')).toBe(true);
    expect(three.className).toBe('nhsw-filter__columns');
  });
});

describe('nhswFilter: dates (A11Y-1, ui-spec 3.2 and 3.6, optional specific dates)', () => {
  const startEnd = (extraEnd = {}) => ({
    start: { id: 'date-start', namePrefix: 'date-start', fieldset: { legend: { text: 'Start date' } }, hint: { text: 'For example, 1 9 2026' } },
    end: { id: 'date-end', namePrefix: 'date-end', fieldset: { legend: { text: 'End date' } }, hint: { text: 'For example, 1 9 2026' }, ...extraEnd },
  });
  const withSpecificDates = (extraEnd) => [{
    ...DATE_RANGE,
    params: { ...DATE_RANGE.params, items: [...DATE_RANGE.params.items, { value: 'specific', text: 'Choose specific dates', conditional: { dateRange: startEnd(extraEnd) } }] },
  }];
  const dateFields = (doc) => [...doc.querySelectorAll('#date-start-day, #date-start-month, #date-start-year, #date-end-day, #date-end-month, #date-end-year')];

  it('offers presets and specific dates as one radio group ("Presets and specific dates are one radio group")', () => {
    const doc = dom(base({ groups: withSpecificDates() }));
    const labels = [...doc.querySelectorAll('.nhsw-radios__label')].map(visibleText);
    expect(labels).toEqual(['All', 'Last 3 months', 'Last 6 months', 'Last 9 months', 'Last 12 months', 'Choose specific dates']);
    const specific = doc.querySelector('input[value="specific"]');
    const reveal = doc.getElementById(specific.getAttribute('data-aria-controls'));
    expect(reveal.classList.contains('nhsw-radios__conditional')).toBe(true);
    expect(reveal.querySelector('#date-start-day')).not.toBeNull();
    expect(reveal.querySelector('#date-end-year')).not.toBeNull();
  });

  it('gives every start and end date field autocomplete "off", never a date of birth ("Filter dates don\'t ask for a date of birth")', () => {
    const fields = dateFields(dom(base({ groups: withSpecificDates() })));
    expect(fields).toHaveLength(6);
    for (const field of fields) expect(field.getAttribute('autocomplete'), field.id).toBe('off');
  });

  it('gives the standalone dateRange group autocomplete "off" on all six fields and label-sized inner legends', () => {
    const doc = dom(base({ groups: [{ type: 'dateRange', column: 1, params: { fieldset: { legend: { text: 'Dates' } }, ...startEnd() } }] }));
    const fields = dateFields(doc);
    expect(fields).toHaveLength(6);
    for (const field of fields) expect(field.getAttribute('autocomplete'), field.id).toBe('off');
    for (const id of ['date-start', 'date-end']) {
      const legend = doc.getElementById(`${id}-day`).closest('fieldset').querySelector('legend');
      expect(legend.classList.contains('nhsw-label'), `${id} legend`).toBe(true);
    }
    for (const field of fields) expect(doc.querySelector(`label[for="${field.id}"]`), field.id).not.toBeNull();
  });

  it('shows a date error at the date, with aria-invalid, so the service can say what is wrong ("An invalid date range applies nothing")', () => {
    const doc = dom(base({ groups: withSpecificDates({ errorMessage: { text: 'End date must be the same as or after the start date' } }) }));
    const group = doc.getElementById('date-end-day').closest('.nhsw-form-group');
    expect(group.classList.contains('nhsw-form-group--error')).toBe(true);
    expect(group.querySelector('.nhsw-error-message').textContent).toContain('End date must be the same as or after the start date');
    expect(doc.getElementById('date-end-day').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('nhswFilter: every string is a parameter, and Welsh puts no English in the page ("I can use it in Welsh")', () => {
  const CY = {
    lang: 'cy',
    toggleText: '[CY] Hidlwyr',
    countText: { zero: '[CY] zero {count}', one: '[CY] one {count}', two: '[CY] two {count}', few: '[CY] few {count}', many: '[CY] many {count}', other: '[CY] other {count}' },
    appliedLabelText: '[CY] applied label',
    removeText: '[CY] remove {filter}',
    clearText: '[CY] clear',
    clearUnavailableText: '[CY] nothing to clear',
    applyText: '[CY] apply',
  };
  const ENGLISH = ['Filters', 'filter applied', 'filters applied', 'Applied filters', 'Remove filter', 'Clear filters', 'No filters to clear', 'Apply filters'];
  const CY_GROUPS = [{ type: 'checkboxes', column: 1, params: { idPrefix: 'p', name: 'p', fieldset: { legend: { text: '[CY] grŵp' } }, items: [{ text: '[CY] ECG', value: 'ecg' }] } }];

  function welsh(applied) {
    return dom({ id: ID, action: '', groups: CY_GROUPS, clearHref: '?', applied, ...CY });
  }

  it('renders the Welsh strings everywhere, with lang="cy" on the root', () => {
    const doc = welsh([chip('[CY] ECG'), chip('[CY] 3 mis')]);
    expect(doc.getElementById(ID).getAttribute('lang')).toBe('cy');
    expect(shownText(doc.getElementById(`${ID}-toggle`))).toBe('[CY] Hidlwyr (2)');
    expect(spokenText(doc.getElementById(`${ID}-toggle`))).toBe('[CY] Hidlwyr, [CY] two 2');
    expect(doc.getElementById(`${ID}-applied-label`).textContent).toBe('[CY] applied label');
    expect([...doc.querySelectorAll('.nhsw-filter__chip')].map(spokenText)).toEqual(['[CY] remove [CY] ECG', '[CY] remove [CY] 3 mis']);
    expect(doc.querySelector('.nhsw-filter__clear').textContent.trim()).toBe('[CY] clear');
    expect(doc.querySelector('button[type="submit"]').textContent.trim()).toBe('[CY] apply');
  });

  it('renders the unavailable Clear filters and its reason in Welsh ("The unavailable way to clear filters is in Welsh")', () => {
    const doc = welsh([]);
    const clear = doc.querySelector('.nhsw-filter__clear');
    expect(clear.textContent.trim()).toBe('[CY] clear');
    expect(doc.getElementById(clear.getAttribute('aria-describedby')).textContent).toBe('[CY] nothing to clear');
  });

  it.each([[0], [1], [3], [8]])('writes none of the English defaults with %i applied', (n) => {
    const html = render({ id: ID, action: '', groups: CY_GROUPS, clearHref: '?', applied: Array.from({ length: n }, (_, i) => chip(`[CY] f${i}`)), ...CY });
    const text = new JSDOM(html).window.document.body.textContent;
    for (const english of ENGLISH) expect(text, english).not.toContain(english);
  });

  it.each([
    [1, 'one'], [2, 'two'], [3, 'few'], [6, 'many'], [4, 'other'], [8, 'other'],
  ])('picks the Welsh plural form for %i applied (%s)', (n, form) => {
    const doc = welsh(Array.from({ length: n }, (_, i) => chip(`[CY] f${i}`)));
    expect(spokenText(doc.getElementById(`${ID}-toggle`))).toBe(`[CY] Hidlwyr, [CY] ${form} ${n}`);
  });

  it('uses the service\'s English strings when it passes them', () => {
    const doc = dom(base({ applied: [chip('ECG'), chip('Final')], toggleText: 'Refine', countManyText: '{count} active', appliedLabelText: 'Active', removeText: 'Drop {filter}', clearText: 'Reset', applyText: 'Show results' }));
    expect(shownText(doc.getElementById(`${ID}-toggle`))).toBe('Refine (2)');
    expect(spokenText(doc.getElementById(`${ID}-toggle`))).toBe('Refine, 2 active');
    expect(doc.getElementById(`${ID}-applied-label`).textContent).toBe('Active');
    expect(spokenText(doc.querySelector('.nhsw-filter__chip'))).toBe('Drop ECG');
    expect(doc.querySelector('.nhsw-filter__clear').textContent.trim()).toBe('Reset');
    expect(doc.querySelector('button[type="submit"]').textContent.trim()).toBe('Show results');
  });

  it('uses countOneText for one filter', () => {
    const doc = dom(base({ applied: [chip('ECG')], countOneText: 'one on' }));
    expect(spokenText(doc.getElementById(`${ID}-toggle`))).toBe('Filters, one on');
  });
});
