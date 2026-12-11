import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest';
import { configure } from '../../../packages/web/src/nunjucks.config.js';
import { runScript } from '../support/load-script.js';
import { spokenText } from '../support/accessible-text.js';

const BUILDS = [
  ['source', 'packages/web/src/js/nhsw-behaviours.js'],
  ['minified', 'packages/web/dist/nhsw-behaviours.min.js'],
];

const COUNT_HTML = `
  <textarea id="ta" maxlength="10" aria-describedby="ta-count" data-max-length="10" data-max-length-target="ta-count"></textarea>
  <div class="nhsw-hint nhsw-textarea__count" id="ta-count">You have 10 characters remaining</div>
`;

const EXPANDER_HTML = `
  <button class="nhsw-expander__button" aria-controls="panel" aria-expanded="false">Show</button>
  <div id="panel" hidden>Content</div>
`;

const TIMEOUT_HTML = `
  <dialog class="nhsw-timeout-modal" open>
    <p><span data-nhsw-timeout-countdown data-seconds="100">1 minute and 40 seconds</span>
    <span data-nhsw-timeout-live></span></p>
    <button type="button" data-nhsw-timeout-dismiss>Stay logged in</button>
  </dialog>
`;

const EXCLUSIVE_HTML = `
  <input type="checkbox" name="contact" id="email" data-aria-controls="email-more">
  <div id="email-more" class="nhsw-checkboxes__conditional nhsw-checkboxes__conditional--hidden">More</div>
  <input type="checkbox" name="contact" id="phone" disabled>
  <input type="checkbox" name="contact" id="none" data-checkbox-exclusive>
`;

const TABS_HTML = `
  <div class="nhsw-tabs">
    <ul class="nhsw-tabs__list">
      <li><a class="nhsw-tabs__tab nhsw-tabs__tab--selected" id="tab-a" href="#:r0:" aria-controls=":r0:">A</a></li>
      <li><a class="nhsw-tabs__tab" id="tab-b" href="#:r1:" aria-controls=":r1:">B</a></li>
    </ul>
    <div class="nhsw-tabs__panel" id=":r0:">First</div>
    <div class="nhsw-tabs__panel" id=":r1:">Second</div>
  </div>
`;

// ST-017 filter, rendered by the real nhswFilter macro (ui-spec 3.11).
let nunjucksEnv;
beforeAll(() => {
  nunjucksEnv = configure({ noCache: true });
});
function filterHtml(id, extra = {}) {
  const params = {
    id,
    action: '/test-results',
    clearHref: '/test-results',
    applied: [
      { text: 'ECG', removeHref: '/test-results?test-set=haematology' },
      { text: 'Haematology', removeHref: '/test-results?test-set=ecg' },
    ],
    groups: [{
      type: 'checkboxes',
      params: {
        idPrefix: `${id}-set`,
        name: 'test-set',
        fieldset: { legend: { text: 'Test set' } },
        items: [{ text: 'ECG', value: 'ecg', checked: true }, { text: 'Haematology', value: 'haematology', checked: true }],
      },
    }],
    ...extra,
  };
  return nunjucksEnv.renderString('{% from "filter/macro.njk" import nhswFilter %}{{ nhswFilter(params) }}', { params });
}
const nextFrame = () => new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
const twoFrames = async () => { await nextFrame(); await nextFrame(); };

const NAV_HTML = `
  <nav class="nhsw-site-header__nav">
    <ul class="nhsw-site-header__nav-list">
      <li><a class="nhsw-site-header__nav-link" href="#one">One</a></li>
    </ul>
  </nav>
`;

describe.each(BUILDS)('nhsw-behaviours.js lifecycle (%s)', (label, SCRIPT) => {
  const api = () => window.NhswBehaviours;
  const byId = (id) => document.getElementById(id);
  const query = (selector) => document.querySelector(selector);

  function load(html) {
    document.body.innerHTML = html;
    runScript(SCRIPT);
  }

  function addToPage(html) {
    const root = document.createElement('div');
    root.innerHTML = html;
    document.body.appendChild(root);
    return root;
  }

  afterEach(() => {
    window.NhswBehaviours.destroy();
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('initAll', () => {
    it('is exposed on window together with destroy', () => {
      load('');
      expect(typeof api().initAll).toBe('function');
      expect(typeof api().destroy).toBe('function');
    });

    it('enhances markup added after the script has run', () => {
      load('');
      addToPage(EXPANDER_HTML);
      query('.nhsw-expander__button').click();
      expect(byId('panel').hidden).toBe(true);

      api().initAll();
      query('.nhsw-expander__button').click();
      expect(byId('panel').hidden).toBe(false);
    });

    it('binds each element once however many times it is called', () => {
      load(EXPANDER_HTML + COUNT_HTML);
      api().initAll();
      api().initAll();
      query('.nhsw-expander__button').click();
      expect(byId('panel').hidden).toBe(false);
      expect(document.querySelectorAll('.nhsw-character-count__status')).toHaveLength(1);
    });

    it('only enhances inside the scope it is given', () => {
      load('');
      const first = addToPage('<textarea data-max-length="5" data-max-length-target="a"></textarea><div id="a">x</div>');
      addToPage('<textarea data-max-length="5" data-max-length-target="b"></textarea><div id="b">y</div>');
      api().initAll(first);
      expect(document.querySelectorAll('.nhsw-character-count__status')).toHaveLength(1);
      expect(byId('b').textContent).toBe('y');
    });

    it('enhances the scope element itself', () => {
      load('');
      const root = addToPage(TABS_HTML);
      api().initAll(root.querySelector('.nhsw-tabs'));
      expect(byId('tab-a').getAttribute('role')).toBe('tab');
    });

    it('does nothing when the scope is null, as an empty framework ref would be', () => {
      load('');
      addToPage(COUNT_HTML);
      api().initAll(null);
      expect(query('.nhsw-character-count__status')).toBeNull();
    });

    it('retries an element whose target was not on the page the first time', () => {
      load('<textarea data-max-length="5" data-max-length-target="late"></textarea>');
      expect(query('.nhsw-character-count__status')).toBeNull();
      addToPage('<div id="late">count</div>');
      api().initAll();
      expect(query('.nhsw-character-count__status').textContent).toBe('You have 5 characters remaining');
    });
  });

  describe('destroy', () => {
    it('puts the character count markup back, keeping the original text node', () => {
      document.body.innerHTML = COUNT_HTML;
      const textNode = byId('ta-count').firstChild;
      runScript(SCRIPT);
      byId('ta').value = 'abc';
      byId('ta').dispatchEvent(new Event('input'));

      api().destroy();

      expect(document.querySelectorAll('.nhsw-character-count__status, .nhsw-character-count__sr-status')).toHaveLength(0);
      expect(byId('ta').getAttribute('maxlength')).toBe('10');
      expect(byId('ta-count').classList.contains('nhsw-visually-hidden')).toBe(false);
      expect(byId('ta-count').firstChild).toBe(textNode);
      expect(byId('ta-count').textContent).toBe('You have 10 characters remaining');
    });

    it('stops the character count timer and input listener', () => {
      vi.useFakeTimers();
      load(COUNT_HTML);
      byId('ta').dispatchEvent(new Event('focus'));
      expect(vi.getTimerCount()).toBe(1);

      api().destroy();
      byId('ta').value = 'abc';
      byId('ta').dispatchEvent(new Event('input'));

      expect(vi.getTimerCount()).toBe(0);
      expect(byId('ta-count').textContent).toBe('You have 10 characters remaining');
    });

    it('stops the timeout countdown and restores its text', () => {
      vi.useFakeTimers();
      load(TIMEOUT_HTML);
      vi.advanceTimersByTime(20000);
      expect(query('[data-nhsw-timeout-live]').textContent).not.toBe('');

      api().destroy(query('dialog'));

      expect(vi.getTimerCount()).toBe(0);
      expect(query('[data-nhsw-timeout-countdown]').textContent).toBe('1 minute and 40 seconds');
      expect(query('[data-nhsw-timeout-live]').textContent).toBe('');
    });

    it('only tears down what is inside the scope', () => {
      load('');
      const first = addToPage('<button class="nhsw-expander__button" aria-controls="p1" aria-expanded="false">1</button><div id="p1" hidden></div>');
      const second = addToPage('<button class="nhsw-expander__button" aria-controls="p2" aria-expanded="false">2</button><div id="p2" hidden></div>');
      api().initAll();

      api().destroy(first);
      first.querySelector('button').click();
      second.querySelector('button').click();

      expect(byId('p1').hidden).toBe(true);
      expect(byId('p2').hidden).toBe(false);
    });

    it('does nothing when the scope is null', () => {
      load(EXPANDER_HTML);
      api().destroy(null);
      query('.nhsw-expander__button').click();
      expect(byId('panel').hidden).toBe(false);
    });

    it('tears down elements that have already been removed from the page', () => {
      vi.useFakeTimers();
      load('');
      const root = addToPage(TIMEOUT_HTML);
      api().initAll(root);
      root.remove();
      api().destroy(root);
      expect(vi.getTimerCount()).toBe(0);
    });

    it('allows the same markup to be enhanced again, binding once', () => {
      load(EXPANDER_HTML);
      api().destroy();
      api().initAll();
      query('.nhsw-expander__button').click();
      expect(byId('panel').hidden).toBe(false);
    });

    it('restores the file upload status', () => {
      load(`
        <div class="nhsw-file-upload">
          <input type="file" class="nhsw-file-upload__input">
          <span class="nhsw-file-upload__status">No file chosen</span>
        </div>
      `);
      const input = query('.nhsw-file-upload__input');
      Object.defineProperty(input, 'files', { value: [{ name: 'scan.pdf' }], configurable: true });
      input.dispatchEvent(new Event('change'));
      expect(query('.nhsw-file-upload__status').textContent).toBe('scan.pdf');

      api().destroy();
      input.dispatchEvent(new Event('change'));

      expect(query('.nhsw-file-upload__status').textContent).toBe('No file chosen');
      expect(query('.nhsw-file-upload').classList.contains('nhsw-file-upload--has-file')).toBe(false);
    });

    it('restores tab markup and stops switching tabs', () => {
      load(TABS_HTML);
      const before = TABS_HTML.replace(/\s+/g, ' ').trim();
      byId('tab-b').click();

      api().destroy();

      expect(byId('tab-a').hasAttribute('role')).toBe(false);
      expect(byId('tab-a').hasAttribute('tabindex')).toBe(false);
      expect(byId('tab-a').classList.contains('nhsw-tabs__tab--selected')).toBe(true);
      expect(query('.nhsw-tabs__list').hasAttribute('role')).toBe(false);
      expect(byId(':r1:').hasAttribute('role')).toBe(false);
      expect(byId(':r1:').classList.contains('nhsw-tabs__panel--hidden')).toBe(false);
      expect(before).toContain('nhsw-tabs__tab--selected');
      byId('tab-b').click();
      expect(byId('tab-b').classList.contains('nhsw-tabs__tab--selected')).toBe(false);
    });

    it('removes the navigation menu it created and disconnects its observer', () => {
      const observer = { observe: vi.fn(), disconnect: vi.fn() };
      vi.stubGlobal('ResizeObserver', vi.fn(function ResizeObserver() { return observer; }));
      load(NAV_HTML);
      expect(query('.nhsw-site-header__menu')).not.toBeNull();

      api().destroy();

      expect(observer.disconnect).toHaveBeenCalledTimes(1);
      expect(query('.nhsw-site-header__menu')).toBeNull();
      expect(query('nav').classList.contains('nhsw-site-header__nav--enhanced')).toBe(false);
    });

    it('keeps a navigation menu that was already in the markup', () => {
      load(NAV_HTML.replace('</ul>', '<li class="nhsw-site-header__menu" hidden><button type="button" class="nhsw-site-header__menu-toggle" aria-expanded="false">More</button></li></ul>'));
      api().destroy();
      expect(query('.nhsw-site-header__menu').hasAttribute('hidden')).toBe(true);
    });

    it('stops an error summary link from moving focus', () => {
      load('<div class="nhsw-error-summary" data-module="nhsw-error-summary"><a href="#name">Enter a name</a></div><label for="name">Name</label><input id="name">');
      expect(query('.nhsw-error-summary').getAttribute('tabindex')).toBe('-1');

      api().destroy();
      expect(query('.nhsw-error-summary').hasAttribute('tabindex')).toBe(false);

      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      query('.nhsw-error-summary a').dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('elements with ids that are not valid CSS selectors, such as React useId values', () => {
    it('wires tabs to their panels', () => {
      load(TABS_HTML);
      byId('tab-b').click();
      expect(byId(':r1:').classList.contains('nhsw-tabs__panel--hidden')).toBe(false);
      expect(byId(':r0:').classList.contains('nhsw-tabs__panel--hidden')).toBe(true);
    });
  });

  describe('exclusive checkboxes tell frameworks what changed', () => {
    it('fires click and change on a checkbox it clears, and closes its conditional content', () => {
      load(EXCLUSIVE_HTML);
      byId('email').click();
      expect(byId('email-more').classList.contains('nhsw-checkboxes__conditional--hidden')).toBe(false);

      const clicked = vi.fn();
      const changed = vi.fn();
      byId('email').addEventListener('click', clicked);
      byId('email').addEventListener('change', changed);
      byId('none').click();

      expect(byId('email').checked).toBe(false);
      expect(clicked).toHaveBeenCalledTimes(1);
      expect(changed).toHaveBeenCalledTimes(1);
      expect(byId('email-more').classList.contains('nhsw-checkboxes__conditional--hidden')).toBe(true);
    });

    it('fires change on the exclusive checkbox when another option clears it', () => {
      load(EXCLUSIVE_HTML);
      byId('none').click();
      const changed = vi.fn();
      byId('none').addEventListener('change', changed);
      byId('email').click();
      expect(byId('none').checked).toBe(false);
      expect(byId('email').checked).toBe(true);
      expect(changed).toHaveBeenCalledTimes(1);
    });

    it('still clears a disabled checkbox', () => {
      load(EXCLUSIVE_HTML);
      byId('phone').checked = true;
      byId('none').click();
      expect(byId('phone').checked).toBe(false);
    });
  });

  describe('filter (nhsw-filter, ST-017)', () => {
    const toggle = (id = 'test-filter') => byId(`${id}-toggle`);
    const panel = (id = 'test-filter') => byId(`${id}-panel`);
    const title = (id = 'test-filter') => byId(id).querySelector('.nhsw-filter__title');

    it('starts on filter markup added after the page has loaded, and opens and closes it ("Filters added after the page has loaded work once started")', () => {
      load('');
      const container = addToPage(filterHtml('test-filter', { applied: [] }));
      api().initAll(container);
      expect(toggle().hidden).toBe(false);
      expect(panel().hidden).toBe(true);
      toggle().click();
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      toggle().click();
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(container.querySelector('.nhsw-filter__clear').getAttribute('aria-disabled')).toBe('true');
    });

    it('binds once however many times it is started ("Starting the filters twice does not double their behaviour")', () => {
      load(filterHtml('test-filter'));
      api().initAll();
      api().initAll(byId('test-filter'));
      toggle().click();
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
    });

    it('puts the markup back as the macro rendered it and stops listening ("Stopping the filters removes their behaviour and puts back the markup")', () => {
      document.body.innerHTML = filterHtml('test-filter');
      const rendered = byId('test-filter').outerHTML;
      runScript(SCRIPT);
      toggle().click();

      api().destroy(byId('test-filter'));

      expect(byId('test-filter').outerHTML).toBe(rendered);
      expect(toggle().hidden).toBe(true);
      expect(title().hidden).toBe(false);
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      toggle().click();
      expect(panel().hidden).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
    });

    it('cancels a focus frame that has not run yet', async () => {
      load('');
      const container = addToPage(filterHtml('test-filter', { focusToggle: true }));
      api().initAll(container);
      api().destroy(container);
      await twoFrames();
      expect(document.activeElement).not.toBe(toggle());
    });

    it('works again after destroy and initAll, one action per press ("Filters work again after being stopped and started again")', () => {
      load(filterHtml('test-filter'));
      api().destroy();
      api().initAll();
      toggle().click();
      expect(panel().hidden).toBe(false);
      toggle().click();
      expect(panel().hidden).toBe(true);
    });

    it('starts again from data-open, not from how it was left', () => {
      load(filterHtml('test-filter'));
      toggle().click();
      api().destroy();
      api().initAll();
      expect(panel().hidden).toBe(true);
    });

    it('starts open on markup added later when the service chose open ("Filters started without a reload open or closed as the service chose")', () => {
      load('');
      const container = addToPage(filterHtml('ward-filter', { open: true }));
      api().initAll(container);
      expect(panel('ward-filter').hidden).toBe(false);
      expect(toggle('ward-filter').getAttribute('aria-expanded')).toBe('true');
      toggle('ward-filter').click();
      expect(panel('ward-filter').hidden).toBe(true);
    });

    it('stopping one filter leaves another working ("Stopping one set of filters leaves others on the page working")', () => {
      load('');
      const first = addToPage(filterHtml('first-filter'));
      addToPage(filterHtml('second-filter'));
      api().initAll();
      api().destroy(first);
      toggle('first-filter').click();
      toggle('second-filter').click();
      expect(panel('first-filter').hidden).toBe(false);
      expect(toggle('first-filter').hidden).toBe(true);
      expect(panel('second-filter').hidden).toBe(false);
      expect(toggle('second-filter').getAttribute('aria-expanded')).toBe('true');
      toggle('second-filter').click();
      expect(panel('second-filter').hidden).toBe(true);
    });

    it('focuses the toggle once for data-focus-toggle, not again when restarted on the same nodes ("focusToggle focuses the toggle once after a re-render")', async () => {
      load('');
      const container = addToPage('<h2 id="results" tabindex="-1">Results</h2>' + filterHtml('test-filter', { focusToggle: true }));
      api().initAll(container);
      await twoFrames();
      expect(document.activeElement).toBe(toggle());

      byId('results').focus();
      api().destroy(container);
      api().initAll(container);
      await twoFrames();
      expect(document.activeElement).toBe(byId('results'));
    });

    it('leaves focus with an error summary when asked to focus the toggle', async () => {
      load('');
      const container = addToPage('<div class="nhsw-error-summary" tabindex="-1"><h2>There is a problem</h2></div>' + filterHtml('test-filter', { focusToggle: true }));
      api().initAll(container);
      await twoFrames();
      expect(document.activeElement).not.toBe(toggle());
    });

    it('puts focus back on the new toggle after an app replaces the filters while focus was in them (A11Y-3, "Focus isn\'t lost when an app replaces the filters")', async () => {
      load('');
      const container = addToPage(filterHtml('test-filter'));
      api().initAll(container);
      container.querySelectorAll('.nhsw-filter__chip')[1].focus();

      api().destroy(container);
      container.innerHTML = filterHtml('test-filter', { applied: [{ text: 'ECG', removeHref: '/test-results' }] });
      api().initAll(container);
      await twoFrames();

      expect(document.activeElement).toBe(toggle());
      expect(spokenText(toggle())).toBe('Filters, 1 filter applied');
    });

    it('never takes focus from somewhere the app has put it ("Restoring focus never takes it from somewhere else")', async () => {
      load('');
      const container = addToPage(filterHtml('test-filter'));
      const heading = addToPage('<h2 id="results" tabindex="-1">Results</h2>');
      api().initAll(container);
      toggle().focus();

      api().destroy(container);
      container.innerHTML = filterHtml('test-filter', { applied: [] });
      heading.querySelector('h2').focus();
      api().initAll(container);
      await twoFrames();

      expect(document.activeElement).toBe(byId('results'));
    });

    it('forgets where focus was after the next initAll, so it never steals focus later', async () => {
      load('');
      const container = addToPage(filterHtml('test-filter'));
      api().initAll(container);
      toggle().focus();

      api().destroy(container);
      container.innerHTML = '';
      api().initAll(container);
      container.innerHTML = filterHtml('test-filter');
      api().initAll(container);
      await twoFrames();

      expect(document.activeElement).not.toBe(toggle());
    });

    it('does not move focus to the toggle on a later initAll because of #{id} in the address', async () => {
      window.history.replaceState(null, '', '#test-filter');
      try {
        load('');
        const container = addToPage(filterHtml('test-filter'));
        api().initAll(container);
        await twoFrames();
        expect(document.activeElement).not.toBe(toggle());
      } finally {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    it('needs nothing to start or stop for the unavailable Clear filters', () => {
      document.body.innerHTML = filterHtml('test-filter', { applied: [] });
      const clear = document.querySelector('.nhsw-filter__clear');
      const before = clear.outerHTML;
      runScript(SCRIPT);
      expect(clear.outerHTML).toBe(before);
      api().destroy();
      expect(clear.outerHTML).toBe(before);
    });
  });
});
