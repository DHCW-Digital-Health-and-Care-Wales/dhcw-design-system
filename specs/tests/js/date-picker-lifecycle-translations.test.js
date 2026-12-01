import { describe, it, expect, afterEach, vi } from 'vitest';
import { runScript } from '../support/load-script.js';

const BUILDS = [
  ['source', 'dist/nhsw-date-picker.js'],
  ['minified', 'dist/nhsw-date-picker.min.js'],
];

const MONTHS = Array.from({ length: 12 }, (_, i) => `Month${i + 1}`).join(',');
const SHORT_MONTHS = Array.from({ length: 12 }, (_, i) => `M${i + 1}`).join(',');
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => `Weekday${i + 1}`).join(',');
const SHORT_WEEKDAYS = Array.from({ length: 7 }, (_, i) => `W${i + 1}`).join(',');

describe.each(BUILDS)('nhsw-date-picker.js lifecycle, translations and escaping (%s)', (label, SCRIPT) => {
  const query = (selector) => document.querySelector(selector);
  const api = () => window.NhswDatePicker;

  function hook(attributes = {}, labelText = 'Booking date') {
    document.body.innerHTML = '';
    const text = document.createElement('label');
    text.setAttribute('for', attributes['data-input-id'] || 'when');
    text.textContent = labelText;
    const el = document.createElement('div');
    el.className = 'nhsw-date-picker';
    el.setAttribute('data-module', 'nhsw-date-picker');
    el.setAttribute('data-input-id', 'when');
    Object.entries(attributes).forEach(([name, value]) => el.setAttribute(name, value));
    document.body.append(text, el);
    runScript(SCRIPT);
    return el;
  }

  const open = () => query('.nhsw-date-picker__toggle').click();

  afterEach(() => {
    window.NhswDatePicker.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('values and labels cannot inject HTML', () => {
    const HOSTILE = '"><img src="x" data-injected>';

    it.each(['data-value', 'data-input-name', 'data-describedby'])('treats %s as text', (name) => {
      hook({ [name]: HOSTILE });
      expect(query('[data-injected]')).toBeNull();
      const input = query('.nhsw-date-picker__input');
      const attribute = { 'data-value': 'value', 'data-input-name': 'name', 'data-describedby': 'aria-describedby' }[name];
      expect(input.getAttribute(attribute)).toBe(HOSTILE);
    });

    it('treats the input id as text, and still finds its label', () => {
      hook({ 'data-input-id': HOSTILE });
      expect(query('[data-injected]')).toBeNull();
      expect(query('.nhsw-date-picker__input').id).toBe(HOSTILE);
      expect(query('.nhsw-date-picker__toggle').getAttribute('aria-label')).toBe('Open calendar for Booking date');
    });

    it('treats the label text as text', () => {
      hook({}, HOSTILE);
      expect(query('[data-injected]')).toBeNull();
      expect(query('.nhsw-date-picker__toggle').getAttribute('aria-label')).toBe(`Open calendar for ${HOSTILE}`);
    });

    it('treats every translation as text', () => {
      const names = ['open-calendar', 'choose', 'placeholder', 'cancel', 'ok', 'today', 'previous-month'];
      hook({
        ...Object.fromEntries(names.map((name) => [`data-nhsw-date-${name}`, HOSTILE])),
        'data-nhsw-date-month-names': Array(12).fill(HOSTILE).join(','),
        'data-nhsw-date-weekday-names': Array(7).fill(HOSTILE).join(','),
        'data-nhsw-date-short-weekday-names': Array(7).fill(HOSTILE).join(','),
      });
      open();
      expect(query('[data-injected]')).toBeNull();
      expect(query('.nhsw-date-picker__cancel-button').textContent).toBe(HOSTILE);
    });
  });

  describe('translations', () => {
    const translated = {
      'data-value': '15-M9-2025',
      'data-nhsw-date-month-names': MONTHS,
      'data-nhsw-date-short-month-names': SHORT_MONTHS,
      'data-nhsw-date-weekday-names': WEEKDAYS,
      'data-nhsw-date-short-weekday-names': SHORT_WEEKDAYS,
      'data-nhsw-date-open-calendar': 'open {label}',
      'data-nhsw-date-choose': 'choose {label}',
      'data-nhsw-date-placeholder': 'pattern',
      'data-nhsw-date-today': 'today-text',
      'data-nhsw-date-plus-one-week': 'week-1',
      'data-nhsw-date-plus-two-weeks': 'week-2',
      'data-nhsw-date-plus-four-weeks': 'week-4',
      'data-nhsw-date-plus-one-month': 'month-1',
      'data-nhsw-date-cancel': 'cancel-text',
      'data-nhsw-date-ok': 'ok-text',
      'data-nhsw-date-previous-year': 'prev-year',
      'data-nhsw-date-previous-month': 'prev-month',
      'data-nhsw-date-next-month': 'next-month',
      'data-nhsw-date-next-year': 'next-year',
    };

    it('translates every piece of text it generates', () => {
      const el = hook(translated);
      open();
      const labels = [...el.querySelectorAll('.nhsw-date-picker__nav-button')].map((b) => b.getAttribute('aria-label'));
      const shortcuts = [...el.querySelectorAll('.nhsw-date-picker__shortcut')].map((b) => b.textContent);
      expect(query('.nhsw-date-picker__toggle').getAttribute('aria-label')).toBe('open Booking date');
      expect(query('.nhsw-date-picker__dialog').getAttribute('aria-label')).toBe('choose Booking date');
      expect(query('.nhsw-date-picker__input').getAttribute('placeholder')).toBe('pattern');
      expect(labels).toEqual(['prev-year', 'prev-month', 'next-month', 'next-year']);
      expect(shortcuts).toEqual(['today-text', 'week-1', 'week-2', 'week-4', 'month-1']);
      expect(query('thead th').textContent).toBe('W1');
      expect(query('thead th').getAttribute('abbr')).toBe('Weekday1');
      expect(query('.nhsw-date-picker__month-year').textContent).toBe('Month9 2025');
      expect(query('.nhsw-date-picker__calendar').getAttribute('aria-label')).toBe('Month9 2025');
      expect(query('[data-date="2025-09-15"]').getAttribute('aria-label')).toBe('15 Month9 2025');
      expect(query('.nhsw-date-picker__cancel-button').textContent).toBe('cancel-text');
      expect(query('.nhsw-date-picker__ok-button').textContent).toBe('ok-text');
    });

    it('writes and reads the value using the translated short month names', () => {
      hook(translated);
      open();
      query('[data-date="2025-09-20"]').click();
      query('.nhsw-date-picker__ok-button').click();
      expect(query('.nhsw-date-picker__input').value).toBe('20-M9-2025');
    });

    it('still reads an English value when short month names are translated', () => {
      hook({ ...translated, 'data-value': '15-Sep-2025' });
      open();
      expect(query('.nhsw-date-picker__day--pending').getAttribute('data-date')).toBe('2025-09-15');
    });

    it('reads translations from an ancestor', () => {
      document.body.innerHTML = '<div data-nhsw-date-cancel="from-wrapper"><div data-module="nhsw-date-picker"></div></div>';
      runScript(SCRIPT);
      expect(query('.nhsw-date-picker__cancel-button').textContent).toBe('from-wrapper');
    });

    it('ignores a list with the wrong number of entries', () => {
      hook({ 'data-value': '15-Sep-2025', 'data-nhsw-date-month-names': 'only,two' });
      open();
      expect(query('.nhsw-date-picker__month-year').textContent).toBe('September 2025');
    });
  });

  describe('lifecycle', () => {
    it('does not initialise the same element twice', () => {
      hook({ 'data-value': '15-Sep-2025' });
      api().initAll();
      api().initAll();
      open();
      expect(query('.nhsw-date-picker__dialog').hasAttribute('hidden')).toBe(false);
    });

    it('initialises the scope element itself', () => {
      document.body.innerHTML = '';
      runScript(SCRIPT);
      document.body.innerHTML = '<div data-module="nhsw-date-picker"></div>';
      api().initAll(query('[data-module]'));
      expect(query('.nhsw-date-picker__toggle')).not.toBeNull();
    });

    it('restores the hook element and removes its document listener on destroy', () => {
      const removed = vi.spyOn(document, 'removeEventListener');
      const el = hook();
      api().destroy(el);
      expect(el.innerHTML).toBe('');
      expect(removed).toHaveBeenCalledWith('click', expect.any(Function));
    });

    it('can be initialised again after destroy', () => {
      const el = hook();
      api().destroy();
      api().initAll();
      expect(el.querySelectorAll('.nhsw-date-picker__toggle')).toHaveLength(1);
      open();
      expect(query('.nhsw-date-picker__dialog').hasAttribute('hidden')).toBe(false);
    });

    it('leaves hand-written markup in place and unbinds it', () => {
      document.body.innerHTML = `
        <div data-module="nhsw-date-picker">
          <input class="nhsw-date-picker__input" type="text">
          <button class="nhsw-date-picker__toggle" type="button" aria-expanded="false">Open</button>
          <div class="nhsw-date-picker__dialog" hidden>
            <button class="nhsw-date-picker__prev-year-button"></button>
            <button class="nhsw-date-picker__prev-button"></button>
            <span class="nhsw-date-picker__month-year"></span>
            <button class="nhsw-date-picker__next-button"></button>
            <button class="nhsw-date-picker__next-year-button"></button>
            <table class="nhsw-date-picker__calendar"><tbody></tbody></table>
            <button class="nhsw-date-picker__cancel-button"></button>
            <button class="nhsw-date-picker__ok-button"></button>
          </div>
        </div>
      `;
      const input = query('input');
      runScript(SCRIPT);
      open();
      api().destroy();

      expect(query('input')).toBe(input);
      expect(query('.nhsw-date-picker__dialog').hasAttribute('hidden')).toBe(true);
      expect(query('.nhsw-date-picker__toggle').getAttribute('aria-expanded')).toBe('false');
      expect(query('tbody').innerHTML).toBe('');
      expect(query('.nhsw-date-picker__calendar').hasAttribute('aria-label')).toBe(false);
      open();
      expect(query('.nhsw-date-picker__dialog').hasAttribute('hidden')).toBe(true);
    });
  });
});
