import { describe, it, expect, afterEach, vi } from 'vitest';
import { runScript } from '../support/load-script.js';

const BUILDS = [
  ['source', 'packages/web/src/js/nhsw-behaviours.js'],
  ['minified', 'packages/web/dist/nhsw-behaviours.min.js'],
];

const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
const attributes = (prefix) => FORMS.map((form) => `${prefix}-${form}="${prefix.slice(10)} ${form} {count}"`).join(' ');

describe.each(BUILDS)('nhsw-behaviours.js translations (%s)', (label, SCRIPT) => {
  const query = (selector) => document.querySelector(selector);

  function load(html) {
    document.body.innerHTML = html;
    runScript(SCRIPT);
  }

  function count(max, wrapperAttributes, fieldAttributes = '') {
    load(`
      <div ${wrapperAttributes}>
        <textarea data-max-length="${max}" data-max-length-target="c" ${fieldAttributes}></textarea>
        <div id="c">initial</div>
      </div>
    `);
    return (value) => {
      query('textarea').value = value;
      query('textarea').dispatchEvent(new Event('input'));
      return query('.nhsw-character-count__status').textContent;
    };
  }

  afterEach(() => {
    window.NhswBehaviours.destroy();
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  describe('character count', () => {
    it.each([
      [0, 'zero'],
      [1, 'one'],
      [2, 'two'],
      [3, 'few'],
      [6, 'many'],
      [4, 'other'],
    ])('uses the Welsh plural form for %i remaining (%s)', (remaining, form) => {
      const type = count(10, 'lang="cy"', attributes('data-nhsw-count-remaining'));
      expect(type('x'.repeat(10 - remaining))).toBe(`count-remaining ${form} ${remaining}`);
    });

    it('uses the over-limit wording once past the limit', () => {
      const type = count(2, 'lang="cy"', attributes('data-nhsw-count-over'));
      expect(type('xxxx')).toBe('count-over two 2');
    });

    it('reads translations from any ancestor, so they can be set once for a page', () => {
      const type = count(5, `lang="cy" ${attributes('data-nhsw-count-remaining')}`);
      expect(type('xxx')).toBe('count-remaining two 2');
    });

    it('falls back to the "other" wording when a plural form is not supplied', () => {
      const type = count(5, 'lang="cy"', 'data-nhsw-count-remaining-other="other only {count}"');
      expect(type('xxx')).toBe('other only 2');
    });

    it('keeps the translated wording in the description instead of overwriting it with English', () => {
      count(5, 'lang="cy"', 'data-nhsw-count-remaining-other="other only {count}"');
      expect(query('#c').textContent).toBe('other only 5');
      expect(query('.nhsw-character-count__sr-status').textContent).toBe('other only 5');
    });

    it('uses English singular and plural rules when no translation is supplied, even on a Welsh page', () => {
      const type = count(5, 'lang="cy"');
      expect(type('xxx')).toBe('You have 2 characters remaining');
      expect(type('xxxx')).toBe('You have 1 character remaining');
    });

    it('still works when the lang attribute is not a valid language tag', () => {
      const type = count(5, 'lang="not a language"', 'data-nhsw-count-remaining-other="other only {count}"');
      expect(type('x')).toBe('other only 4');
    });

    it('treats translations as text, not HTML', () => {
      count(5, '', 'data-nhsw-count-remaining-other="&lt;img src=x&gt; {count}"');
      expect(query('.nhsw-character-count__status').textContent).toBe('<img src=x> 5');
      expect(document.querySelectorAll('img')).toHaveLength(0);
    });
  });

  describe('timeout countdown', () => {
    function countdown(seconds, extra) {
      vi.useFakeTimers();
      load(`
        <dialog class="nhsw-timeout-modal" open lang="cy" ${extra}>
          <span data-nhsw-timeout-countdown data-seconds="${seconds}">start</span>
          <span data-nhsw-timeout-live></span>
        </dialog>
      `);
    }

    const translated = [
      'data-nhsw-timeout-minutes-two="min-two {count}"',
      'data-nhsw-timeout-minutes-other="min-other {count}"',
      'data-nhsw-timeout-seconds-few="sec-few {count}"',
      'data-nhsw-timeout-seconds-other="sec-other {count}"',
      'data-nhsw-timeout-minutes-and-seconds="{seconds} after {minutes}"',
      'data-nhsw-timeout-remaining="left: {time}"',
    ].join(' ');

    it('uses the translated units, joining phrase and plural forms', () => {
      countdown(124, translated);
      vi.advanceTimersByTime(1000);
      expect(query('[data-nhsw-timeout-countdown]').textContent).toBe('sec-few 3 after min-two 2');
    });

    it('translates the screen reader announcement', () => {
      countdown(138, translated);
      vi.advanceTimersByTime(15000);
      expect(query('[data-nhsw-timeout-live]').textContent).toBe('left: sec-few 3 after min-two 2');
    });

    it('keeps the English wording when no translation is supplied', () => {
      countdown(77, '');
      vi.advanceTimersByTime(15000);
      expect(query('[data-nhsw-timeout-countdown]').textContent).toBe('1 minute and 2 seconds');
      expect(query('[data-nhsw-timeout-live]').textContent).toBe('1 minute and 2 seconds remaining');
    });
  });

  describe('navigation menu created by the script', () => {
    const NAV = (extra) => `
      <nav class="nhsw-site-header__nav" ${extra}>
        <ul class="nhsw-site-header__nav-list"><li><a href="#one">One</a></li></ul>
      </nav>
    `;

    it('uses the supplied wording', () => {
      load(NAV('data-nhsw-menu-text="menu-text" data-nhsw-menu-hidden-text="menu-hidden"'));
      expect(query('.nhsw-site-header__menu-toggle').textContent).toBe('menu-hidden menu-text');
      expect(query('.nhsw-site-header__menu-toggle .nhsw-visually-hidden').textContent).toBe('menu-hidden ');
    });

    it('keeps "Browse More" when none is supplied', () => {
      load(NAV(''));
      expect(query('.nhsw-site-header__menu-toggle').textContent).toBe('Browse More');
    });
  });
});
