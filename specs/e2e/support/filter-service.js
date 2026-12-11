'use strict';

// A stand-in for a service that uses nhswFilter (ST-017), for the browser tests.
// It answers requests to /service/... inside Playwright (page.route), rendering a page
// with the real nhswFilter, nhswErrorSummary and the built CSS and behaviours script,
// the way a full-page service does: it reads the filters from the address, checks the
// dates, and builds the chips, remove links and "Clear filters" from the last valid set.
// Every request it is given is recorded, so a test can say what "the service is given".
// Test material only: it is not part of the design system.

const { configure } = require('../../../packages/web/src/nunjucks.config.js');

const env = configure({ noCache: true });
const ID = 'test-filter';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const TEST_SETS = [['biochemistry', 'Biochemistry'], ['ecg', 'ECG'], ['haematology', 'Haematology'], ['microbiology', 'Microbiology'], ['radiology', 'Radiology']];
const STATUSES = [['', 'Any status'], ['final', 'Final'], ['preliminary', 'Preliminary']];
const PRESETS = [['all', 'All'], ['3m', 'Last 3 months'], ['6m', 'Last 6 months'], ['9m', 'Last 9 months'], ['12m', 'Last 12 months']];
const WARDS = [['ward-1', 'Ward 1'], ['ward-2', 'Ward 2']];
const CONSULTANTS = [['', 'Any consultant'], ['pugh', 'Dr Rhian Pugh'], ['davies', 'Mr Owain Davies']];

// Welsh copy is not written yet (content.md: [CY: needs translation]), so the Welsh
// service uses marked placeholders. The tests check that no English reaches the page.
const CY = (text) => `[CY] ${text}`;
const WORDS = {
  en: (text) => text,
  cy: CY,
};

function componentStrings(lang) {
  if (lang !== 'cy') return {};
  return {
    lang: 'cy',
    toggleText: CY('Hidlwyr'),
    countText: { zero: CY('{count} zero'), one: CY('{count} one'), two: CY('{count} two'), few: CY('{count} few'), many: CY('{count} many'), other: CY('{count} other') },
    appliedLabelText: CY('Hidlwyr wedi eu defnyddio'),
    removeText: CY('Tynnu hidlydd: {filter}'),
    clearText: CY('Clirio hidlwyr'),
    clearUnavailableText: CY('Dim hidlwyr i\'w clirio'),
    applyText: CY('Defnyddio hidlwyr'),
  };
}

function realDate(day, month, year) {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) return null;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return date.getUTCDate() === Number(day) && date.getUTCMonth() === Number(month) - 1 ? date : null;
}
const inWords = (date, w) => `${date.getUTCDate()} ${w(MONTHS[date.getUTCMonth()])} ${date.getUTCFullYear()}`;

function without(query, name, value) {
  const next = new URLSearchParams(query);
  const kept = next.getAll(name).filter((v) => value !== undefined && v !== value);
  next.delete(name);
  kept.forEach((v) => next.append(name, v));
  if (name === 'date' && (value === undefined || value === 'specific')) {
    ['day', 'month', 'year'].forEach((part) => { next.delete(`date-start-${part}`); next.delete(`date-end-${part}`); });
  }
  next.delete(`${ID}-applied`);
  return next;
}

// Reads the filters from a query. Returns { valid, errors, chips }.
function readFilters(query, pageName, w, base) {
  const chips = [];
  const errors = [];
  const href = (q) => `${base}${q.toString() ? `?${q}` : ''}`;
  const add = (text, q, removeText) => chips.push({ text, removeHref: href(q), ...(removeText ? { removeText } : {}) });

  if (pageName === 'ward-patients') {
    for (const [value, text] of WARDS) if (query.getAll('ward').includes(value)) add(w(text), without(query, 'ward', value));
    const consultant = CONSULTANTS.find(([value]) => value && value === query.get('consultant'));
    if (consultant) add(`${w('Consultant')}: ${consultant[1]}`, without(query, 'consultant'));
    return { errors, chips };
  }

  if (pageName === 'test-results' || pageName === 'test-results-dates') {
    const term = (query.get('search') || '').trim();
    if (term) add(`${w('Search')}: ${term}`, without(query, 'search'), `${w('Remove search')}: ${term}`);
    for (const [value, text] of TEST_SETS) if (query.getAll('test-set').includes(value)) add(w(text), without(query, 'test-set', value));
    const status = STATUSES.find(([value]) => value && value === query.get('status'));
    if (status) add(`${w('Status')}: ${w(status[1])}`, without(query, 'status'));
  }

  const date = query.get('date');
  const preset = PRESETS.find(([value]) => value !== 'all' && value === date);
  if (preset) add(w(preset[1]), without(query, 'date'));
  if (date === 'specific') {
    const part = (which, p) => (query.get(`date-${which}-${p}`) || '').trim();
    const start = realDate(part('start', 'day'), part('start', 'month'), part('start', 'year'));
    const end = realDate(part('end', 'day'), part('end', 'month'), part('end', 'year'));
    if (!start) errors.push({ field: 'date-start', text: w('Start date must be a real date') });
    if (!end) errors.push({ field: 'date-end', text: w('End date must be a real date') });
    if (start && end && end < start) errors.push({ field: 'date-end', text: w('End date must be the same as or after the start date') });
    if (!errors.length) add(`${inWords(start, w)} ${w('to')} ${inWords(end, w)}`, without(query, 'date'));
  }
  return { errors, chips };
}

function groupsFor(pageName, fields, w, errors) {
  const checked = (name, value) => fields.getAll(name).includes(value);
  const errorFor = (field) => errors.find((e) => e.field === field);
  if (pageName === 'ward-patients') {
    return [
      { type: 'checkboxes', column: 1, params: { idPrefix: 'ward', name: 'ward', fieldset: { legend: { text: w('Ward') } }, hint: { text: w('Select all that apply') }, items: WARDS.map(([value, text]) => ({ value, text: w(text), checked: checked('ward', value) })) } },
      { type: 'select', column: 2, params: { id: 'consultant', name: 'consultant', label: { text: w('Consultant') }, items: CONSULTANTS.map(([value, text]) => ({ value, text: value ? text : w(text), selected: fields.get('consultant') === value })) } },
    ];
  }
  const dateItems = PRESETS.map(([value, text]) => ({ value, text: w(text), checked: (fields.get('date') || 'all') === value }));
  if (pageName === 'test-results-dates') {
    const values = (which) => ({ day: fields.get(`date-${which}-day`) || '', month: fields.get(`date-${which}-month`) || '', year: fields.get(`date-${which}-year`) || '' });
    const date = (which, legend) => ({
      id: `date-${which}`,
      namePrefix: `date-${which}`,
      fieldset: { legend: { text: w(legend) } },
      hint: { text: `${w('For example')}, 1 9 2026` },
      values: values(which),
      ...(w !== WORDS.en ? { labels: { day: w('Day'), month: w('Month'), year: w('Year') } } : {}),
      ...(errorFor(`date-${which}`) ? { errorMessage: { text: errorFor(`date-${which}`).text, ...(w !== WORDS.en ? { visuallyHiddenText: w('Error') } : {}) } } : {}),
    });
    dateItems.push({ value: 'specific', text: w('Choose specific dates'), checked: fields.get('date') === 'specific', conditional: { dateRange: { start: date('start', 'Start date'), end: date('end', 'End date') } } });
  }
  const dateGroup = { type: 'radios', column: 3, params: { idPrefix: 'date', name: 'date', fieldset: { legend: { text: w('Date range') } }, items: dateItems } };
  if (pageName === 'my-appointments') return [{ ...dateGroup, column: 1, params: { ...dateGroup.params, classes: 'nhsw-radios--inline' } }];
  return [
    { type: 'search', column: 1, params: { id: 'search', name: 'search', label: { text: w('Search test results') }, value: fields.get('search') || '' } },
    { type: 'checkboxes', column: 1, params: { idPrefix: 'test-set', name: 'test-set', fieldset: { legend: { text: w('Test set') } }, hint: { text: w('Select all that apply') }, items: TEST_SETS.map(([value, text]) => ({ value, text: w(text), checked: checked('test-set', value) })) } },
    { type: 'select', column: 2, params: { id: 'status', name: 'status', label: { text: w('Status') }, items: STATUSES.map(([value, text]) => ({ value, text: w(text), selected: (fields.get('status') || '') === value })) } },
    dateGroup,
  ];
}

const TITLES = { 'test-results': 'Test results', 'test-results-dates': 'Test results', 'ward-patients': 'Ward patients', 'my-appointments': 'My appointments' };

/** Renders the service page for a request URL like /service/test-results?test-set=ecg or /service/cy/test-results. */
function renderServicePage(url) {
  const parsed = new URL(url);
  const match = parsed.pathname.match(/^\/service\/(?:(cy)\/)?([a-z-]+)$/);
  if (!match || !TITLES[match[2]]) return null;
  const lang = match[1] === 'cy' ? 'cy' : 'en';
  const pageName = match[2];
  const w = WORDS[lang];
  const base = parsed.pathname;
  const submitted = parsed.searchParams;

  let { errors, chips } = readFilters(submitted, pageName, w, base);
  let appliedQuery = new URLSearchParams(submitted);
  appliedQuery.delete(`${ID}-applied`);
  if (errors.length) {
    // Invalid: chips, remove links and Clear filters come from the last valid set (ui-spec 3.9).
    appliedQuery = new URLSearchParams(submitted.get(`${ID}-applied`) || '');
    chips = readFilters(appliedQuery, pageName, w, base).chips;
  }
  const filter = env.renderString('{% from "filter/macro.njk" import nhswFilter %}{{ nhswFilter(params) }}', {
    params: {
      id: ID,
      action: base,
      open: pageName === 'ward-patients',
      applied: chips,
      clearHref: base,
      appliedState: appliedQuery.toString(),
      groups: groupsFor(pageName, submitted, w, errors),
      ...componentStrings(lang),
    },
  });
  const summary = errors.length
    ? env.renderString('{% from "error-summary/macro.njk" import nhswErrorSummary %}{{ nhswErrorSummary(params) }}', {
      params: { titleText: lang === 'cy' ? 'Mae problem wedi codi' : 'There is a problem', errorList: errors.map((e) => ({ text: e.text, href: `#${e.field}-day` })) },
    })
    : '';
  const title = `${errors.length ? w('Error: ') : ''}${w(TITLES[pageName])} – ${w('Example service')}`;
  const results = chips.length ? chips.map((c) => c.text).join(', ') : w('No filters');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="/dist/nhsw.min.css">
</head>
<body>
  <main class="nhsw-main-wrapper" id="maincontent">
    <div class="nhsw-width-container">
      ${summary}
      <h1 class="nhsw-h1">${w(TITLES[pageName])}</h1>
      ${filter}
      <h2 class="nhsw-h2" id="results-heading" tabindex="-1">${w('Results')}</h2>
      <p class="nhsw-body" id="results">${results}</p>
      <p class="nhsw-body"><a class="nhsw-link" href="/service/elsewhere">${w('Another page')}</a></p>
    </div>
  </main>
  <script src="/dist/nhsw-behaviours.min.js"></script>
</body>
</html>`;
}

/**
 * Serves the stand-in service on /service/** for one page. Returns the list of
 * requests the service was given, as URLSearchParams, newest last.
 */
async function useFilterService(page) {
  const requests = [];
  await page.route('**/service/**', async (route) => {
    const url = route.request().url();
    const html = renderServicePage(url);
    if (html === null) {
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><html lang="en"><head><title>Elsewhere</title></head><body><main><h1>Elsewhere</h1></main></body></html>' });
      return;
    }
    const parsed = new URL(url);
    requests.push({ path: parsed.pathname, query: parsed.searchParams });
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
  });
  return requests;
}

/** Renders nhswFilter markup on its own, for single-page app tests. */
function renderFilter(params) {
  return env.renderString('{% from "filter/macro.njk" import nhswFilter %}{{ nhswFilter(params) }}', { params });
}

module.exports = { useFilterService, renderFilter, renderServicePage, ID };
