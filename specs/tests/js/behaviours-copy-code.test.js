import { describe, it, expect, afterEach, vi } from 'vitest';
import { runScript } from '../support/load-script.js';

const BUILDS = [
  ['source', 'packages/web/src/js/nhsw-behaviours.js'],
  ['minified', 'packages/web/dist/nhsw-behaviours.min.js'],
];

const SNIPPET = `
  <div class="nhsw-code-example nhsw-code-example--boxed">
    <div class="nhsw-code-example__box">
      <button type="button" class="nhsw-code-example__copy" data-nhsw-copy-code hidden>Copy code</button>
      <pre tabindex="0"><code><span class="nhsw-code-token--tag">&lt;a</span> class="x"<span class="nhsw-code-token--tag">&gt;</span>Go &amp; see<span class="nhsw-code-token--tag">&lt;/a&gt;</span></code></pre>
      <span class="nhsw-visually-hidden" role="status" aria-live="polite" data-nhsw-copy-status></span>
    </div>
  </div>
`;
const PLAIN_TEXT = '<a class="x">Go & see</a>';

describe.each(BUILDS)('nhsw-behaviours.js copy code (%s)', (label, SCRIPT) => {
  const query = (selector) => document.querySelector(selector);
  const button = () => query('[data-nhsw-copy-code]');
  const status = () => query('[data-nhsw-copy-status]');
  const click = () => button().dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const settle = () => vi.advanceTimersByTimeAsync(0);

  function clipboard(writeText) {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  }

  function load(html = SNIPPET) {
    document.body.innerHTML = html;
    runScript(SCRIPT);
  }

  afterEach(() => {
    window.NhswBehaviours.destroy();
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete navigator.clipboard;
    delete document.execCommand;
  });

  describe('showing the button', () => {
    it('keeps the button hidden until the script has run, so it never shows without working', () => {
      document.body.innerHTML = SNIPPET;
      expect(button().hasAttribute('hidden')).toBe(true);
      runScript(SCRIPT);
      expect(button().hasAttribute('hidden')).toBe(false);
    });

    it('leaves the button hidden when there is no code to copy', () => {
      load('<div class="nhsw-code-example"><button type="button" data-nhsw-copy-code hidden>Copy code</button></div>');
      expect(button().hasAttribute('hidden')).toBe(true);
    });
  });

  describe('copying', () => {
    it('copies the code as plain text, without the highlighting markup and with entities decoded', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      clipboard(writeText);
      load();
      click();
      await settle();
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith(PLAIN_TEXT);
    });

    it('says the code was copied on the button and to screen readers, then goes back after two seconds', async () => {
      vi.useFakeTimers();
      clipboard(() => Promise.resolve());
      load();
      click();
      await settle();
      expect(button().textContent).toBe('Copied!');
      expect(status().textContent).toBe('Code copied');

      await vi.advanceTimersByTimeAsync(1999);
      expect(button().textContent).toBe('Copied!');
      await vi.advanceTimersByTimeAsync(1);
      expect(button().textContent).toBe('Copy code');
      expect(status().textContent).toBe('');
    });

    it('starts the two seconds again when the button is pressed again', async () => {
      vi.useFakeTimers();
      clipboard(() => Promise.resolve());
      load();
      click();
      await settle();
      await vi.advanceTimersByTimeAsync(1500);
      click();
      await settle();
      await vi.advanceTimersByTimeAsync(1500);
      expect(button().textContent).toBe('Copied!');
      await vi.advanceTimersByTimeAsync(500);
      expect(button().textContent).toBe('Copy code');
    });

    it('uses wording from data attributes, so a Welsh page can translate it', async () => {
      vi.useFakeTimers();
      clipboard(() => Promise.resolve());
      load(SNIPPET.replace('<div class="nhsw-code-example nhsw-code-example--boxed">', '<div lang="cy" data-nhsw-copy-done="done-text" data-nhsw-copy-done-status="done-status"><div class="nhsw-code-example">'));
      click();
      await settle();
      expect(button().textContent).toBe('done-text');
      expect(status().textContent).toBe('done-status');
    });
  });

  describe('browsers without the Clipboard API, or where it refuses', () => {
    it('falls back to copying a selection, then puts focus back on the button', async () => {
      vi.useFakeTimers();
      const execCommand = vi.fn(() => true);
      document.execCommand = execCommand;
      load();
      button().focus();
      click();
      await settle();
      expect(execCommand).toHaveBeenCalledWith('copy');
      expect(document.querySelector('textarea')).toBeNull();
      expect(document.activeElement).toBe(button());
      expect(button().textContent).toBe('Copied!');
    });

    it('falls back when the Clipboard API rejects, for example because permission was refused', async () => {
      vi.useFakeTimers();
      clipboard(() => Promise.reject(new Error('denied')));
      document.execCommand = vi.fn(() => true);
      load();
      click();
      await settle();
      expect(document.execCommand).toHaveBeenCalledWith('copy');
      expect(button().textContent).toBe('Copied!');
    });

    it('selects the code and says so when nothing can copy, leaving the button as it was', async () => {
      vi.useFakeTimers();
      document.execCommand = vi.fn(() => false);
      load();
      click();
      await settle();
      expect(button().textContent).toBe('Copy code');
      expect(status().textContent).toMatch(/Could not copy/);
      expect(window.getSelection().toString()).toBe(PLAIN_TEXT);
    });

    it('treats a throwing execCommand as a failure, not an error', async () => {
      vi.useFakeTimers();
      document.execCommand = vi.fn(() => {
        throw new Error('not allowed');
      });
      load();
      expect(() => click()).not.toThrow();
      await settle();
      expect(status().textContent).toMatch(/Could not copy/);
    });
  });

  describe('single-page apps', () => {
    it('only copies once however many times it is started', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      clipboard(writeText);
      load();
      window.NhswBehaviours.initAll();
      window.NhswBehaviours.initAll(document.body);
      click();
      await settle();
      expect(writeText).toHaveBeenCalledTimes(1);
    });

    it('enhances snippets added after the script ran, only inside the element it is given', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      clipboard(writeText);
      load('');
      const first = document.createElement('div');
      first.innerHTML = SNIPPET;
      const second = document.createElement('div');
      second.innerHTML = SNIPPET;
      document.body.append(first, second);

      window.NhswBehaviours.initAll(first);
      expect(first.querySelector('button').hasAttribute('hidden')).toBe(false);
      expect(second.querySelector('button').hasAttribute('hidden')).toBe(true);
    });

    it('puts the button back as it was on destroy, with the original text, and stops copying', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      clipboard(writeText);
      load();
      const original = button().firstChild;
      click();
      await settle();
      expect(button().textContent).toBe('Copied!');

      window.NhswBehaviours.destroy();
      expect(button().hasAttribute('hidden')).toBe(true);
      expect(button().firstChild).toBe(original);
      expect(button().textContent).toBe('Copy code');
      expect(status().textContent).toBe('');

      click();
      await settle();
      expect(writeText).toHaveBeenCalledTimes(1);
    });

    it('leaves no timer running after destroy', async () => {
      vi.useFakeTimers();
      clipboard(() => Promise.resolve());
      load();
      click();
      await settle();
      expect(vi.getTimerCount()).toBe(1);
      window.NhswBehaviours.destroy();
      expect(vi.getTimerCount()).toBe(0);
    });

    it('does not touch the page if a copy finishes after destroy', async () => {
      vi.useFakeTimers();
      let finish;
      clipboard(() => new Promise((resolve) => { finish = resolve; }));
      load();
      click();
      window.NhswBehaviours.destroy();
      finish();
      await settle();
      expect(button().textContent).toBe('Copy code');
      expect(status().textContent).toBe('');
      expect(vi.getTimerCount()).toBe(0);
    });

    it('works again after destroy and start, for a framework that remounts the component', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      clipboard(writeText);
      load();
      window.NhswBehaviours.destroy();
      window.NhswBehaviours.initAll();
      expect(button().hasAttribute('hidden')).toBe(false);
      click();
      await settle();
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(button().textContent).toBe('Copied!');
    });
  });
});
