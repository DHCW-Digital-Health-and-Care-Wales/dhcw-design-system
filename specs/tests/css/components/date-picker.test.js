import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('date picker toggle, dialog and day states', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe(`@use "components/forms/date-picker";`);
  });

  it('toggle button is link-blue with a fixed 44px width', () => {
    const toggle = block(css, '\\.nhsw-date-picker__toggle');
    expect(toggle).toMatch(/width:\s*44px/);
    expect(toggle).toMatch(/background-color:\s*#005aa8/);
    expect(toggle).toMatch(/border:\s*2px solid #4c6272/);
  });

  it('toggle hover turns light grey with a dark navy icon', () => {
    const hover = block(css, '\\.nhsw-date-picker__toggle:hover');
    expect(hover).toMatch(/background-color:\s*#dbe0e3/i);
    expect(hover).toMatch(/(^|;|\s)color:\s*#0e1b2f/i);
  });

  it('toggle, nav buttons and days focus yellow with a dark bottom bar and no ring', () => {
    for (const selector of ['toggle', 'nav-button', 'day']) {
      const focus = block(css, `\\.nhsw-date-picker__${selector}:focus`);
      expect(focus, selector).toMatch(/background-color:\s*#ffeb3b/);
      expect(focus, selector).toMatch(/box-shadow:\s*inset 0 -3px 0 #212b32/);
      expect(focus, selector).toMatch(/outline:\s*3px solid transparent/);
    }
  });

  it('dialog has a dark 2px border and drop shadow', () => {
    const dialog = block(css, '\\.nhsw-date-picker__dialog');
    expect(dialog).toMatch(/border:\s*2px solid #212b32/);
    expect(dialog).toMatch(/box-shadow:/);
  });

  it('today has a 1px dark outline, and the selected day is blue with white text', () => {
    const today = block(css, '\\.nhsw-date-picker__day--today');
    const pending = block(css, '\\.nhsw-date-picker__day--pending');
    expect(today).toMatch(/border-color:\s*#212b32/);
    expect(today).toMatch(/border-width:\s*1px/);
    expect(pending).toMatch(/background-color:\s*#005aa8/);
    expect(pending).toMatch(/(^|;|\s)color:\s*#ffffff/);
  });

  it('toggle text is white, and the expanded/disabled states get their own backgrounds', () => {
    const toggle = block(css, '\\.nhsw-date-picker__toggle\\b');
    expect(toggle).toMatch(/color:\s*#ffffff/);
    const expanded = block(css, '\\.nhsw-date-picker__toggle\\[aria-expanded=true\\]');
    expect(expanded).toMatch(/background-color:\s*#005aa8/i);
    const disabled = block(css, '\\.nhsw-date-picker__toggle:disabled, \\.nhsw-date-picker__toggle\\[disabled\\]');
    expect(disabled).toMatch(/background-color:\s*#dbe0e3/);
  });

  it('dialog has a white background and a drop shadow', () => {
    const dialog = block(css, '\\.nhsw-date-picker__dialog');
    expect(dialog).toMatch(/background-color:\s*#ffffff/);
    expect(dialog).toMatch(/box-shadow:\s*0 4px 12px rgba\(0,\s*0,\s*0,\s*0\.15\)/);
  });

  it('hover states (nav button, day) use the same light-grey background', () => {
    const navHover = block(css, '\\.nhsw-date-picker__nav-button:hover');
    expect(navHover).toMatch(/background-color:\s*#dbe0e3/);
    const dayHover = block(css, '\\.nhsw-date-picker__day:hover:not\\(\\[disabled\\]\\)');
    expect(dayHover).toMatch(/background-color:\s*#dbe0e3/);
  });

  it('has no shortcut row styles', () => {
    expect(css).not.toMatch(/nhsw-date-picker__shortcut/);
  });

  it('the input is 160px wide on mobile and 176px from the tablet breakpoint', () => {
    expect(block(css, '\\.nhsw-date-picker__input')).toMatch(/width:\s*10rem/);
    expect(css).toMatch(/@media \(min-width: 40\.0625em\)\s*\{\s*\.nhsw-date-picker__input\s*\{[^}]*width:\s*11rem/);
  });

  it('the separated variant sits the calendar button apart from the Day, Month and Year boxes, level with their bottom edge', () => {
    const group = block(css, '\\.nhsw-date-picker__input-group--separated');
    expect(group).toMatch(/align-items:\s*flex-end/);
    const toggle = block(css, '\\.nhsw-date-picker__input-group--separated \\.nhsw-date-picker__toggle');
    expect(toggle).toMatch(/margin-left:\s*1rem/);
    expect(toggle).toMatch(/border:\s*0/);
  });

  it('the footer buttons are at least 64px wide and 40px tall', () => {
    const button = block(css, '\.nhsw-date-picker__dialog-footer \.nhsw-button');
    expect(button).toMatch(/min-width:\s*64px/);
    expect(button).toMatch(/min-height:\s*40px/);
  });

  it('the dialog never overflows a narrow screen', () => {
    expect(block(css, '\\.nhsw-date-picker__dialog')).toMatch(/max-width:\s*calc\(100vw - 2rem\)/);
  });

  it('all interactive buttons (toggle, nav, day) inherit their font family instead of falling back to the browser default button font', () => {
    const toggle = block(css, '\\.nhsw-date-picker__toggle\\b');
    const navButton = block(css, '\\.nhsw-date-picker__nav-button\\b');
    const day = block(css, '\\.nhsw-date-picker__day\\b');
    for (const rule of [toggle, navButton, day]) {
      expect(rule).toMatch(/font-family:\s*inherit/);
    }
  });
});
