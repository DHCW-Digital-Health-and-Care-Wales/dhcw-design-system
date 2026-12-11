import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';

// ST-017, A11Y-1 and ui-spec 3.2: nhswDateInput gains an `autocomplete` param.
// A string puts that value on all 3 fields; { day, month, year } sets each part and a
// part left out keeps its default. The default stays the date of birth tokens, so every
// existing use renders as before.

let env;
function fields(params) {
  const html = env.renderString('{% from "date-input/macro.njk" import nhswDateInput %}{{ nhswDateInput(params) }}', { params });
  const doc = new JSDOM(html).window.document;
  return ['day', 'month', 'year'].map((part) => doc.getElementById(`${params.id}-${part}`));
}
const autocomplete = (params) => fields(params).map((input) => input.getAttribute('autocomplete'));
const DATE = { id: 'dob', namePrefix: 'dob', fieldset: { legend: { text: 'What is your date of birth?' } }, hint: { text: 'For example, 15 3 1984' } };

beforeAll(() => {
  env = configure({ noCache: true });
});

describe('nhswDateInput autocomplete', () => {
  it('keeps its date of birth default when no autocomplete is given ("The date input keeps its date of birth default")', () => {
    expect(autocomplete(DATE)).toEqual(['bday-day', 'bday-month', 'bday-year']);
  });

  it('keeps its date of birth default with values and errors, as on the existing error examples', () => {
    const params = { ...DATE, errorMessage: { text: 'Date of birth must be in the past' }, items: [{ name: 'day', value: '1' }, { name: 'month', value: '1' }, { name: 'year', value: '2099' }] };
    expect(autocomplete(params)).toEqual(['bday-day', 'bday-month', 'bday-year']);
  });

  it('puts "off" on all three fields', () => {
    expect(autocomplete({ ...DATE, id: 'start', namePrefix: 'start', autocomplete: 'off' })).toEqual(['off', 'off', 'off']);
  });

  it('puts any other single token on all three fields', () => {
    expect(autocomplete({ ...DATE, autocomplete: 'cc-exp' })).toEqual(['cc-exp', 'cc-exp', 'cc-exp']);
  });

  it('sets each part from { day, month, year }', () => {
    expect(autocomplete({ ...DATE, autocomplete: { day: 'off', month: 'cc-exp-month', year: 'cc-exp-year' } })).toEqual(['off', 'cc-exp-month', 'cc-exp-year']);
  });

  it('keeps the default for a part left out of the object', () => {
    expect(autocomplete({ ...DATE, autocomplete: { month: 'off' } })).toEqual(['bday-day', 'off', 'bday-year']);
  });

  it('changes nothing else about the fields', () => {
    const before = fields(DATE).map((input) => [input.name, input.getAttribute('inputmode'), input.getAttribute('maxlength'), input.className]);
    const after = fields({ ...DATE, autocomplete: 'off' }).map((input) => [input.name, input.getAttribute('inputmode'), input.getAttribute('maxlength'), input.className]);
    expect(after).toEqual(before);
  });
});
