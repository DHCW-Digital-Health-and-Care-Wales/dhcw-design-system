import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('section break', () => {
  let css = '';
  let library = '';

  beforeAll(() => {
    css = compileProbe('@use "components/layout/section-break";');
    library = compileProbe('@use "index";');
  });

  it('is part of the compiled library', () => {
    expect(library).toContain('.nhsw-section-break--visible');
  });

  it('the base class removes the margin and border a browser gives an hr', () => {
    const base = block(css, '\\.nhsw-section-break');
    expect(base).toMatch(/margin:\s*0/);
    expect(base).toMatch(/border:\s*0/);
  });

  it.each([
    ['m', 16, 24],
    ['l', 32, 40],
    ['xl', 48, 56],
  ])('the %s size adds %ipx above and below on mobile, and %ipx from the tablet breakpoint', (size, mobile, tablet) => {
    const selector = `\\.nhsw-section-break--${size}`;
    const base = block(css, selector);
    expect(base).toMatch(new RegExp(`margin-top:\\s*${mobile}px`));
    expect(base).toMatch(new RegExp(`margin-bottom:\\s*${mobile}px`));
    const wide = new RegExp(`@media \\(min-width: 40\\.0625em\\)\\s*\\{\\s*\\.nhsw-section-break--${size}\\s*\\{[^}]*margin-top:\\s*${tablet}px[^}]*margin-bottom:\\s*${tablet}px`);
    expect(css).toMatch(wide);
  });

  it('the visible modifier draws a 1px line below, in the grey border colour', () => {
    const visible = block(css, '\\.nhsw-section-break--visible');
    expect(visible).toMatch(/border-bottom:\s*1px solid #d8dde0/);
  });

  it('only the visible modifier draws a line', () => {
    for (const selector of ['\\.nhsw-section-break', '\\.nhsw-section-break--m', '\\.nhsw-section-break--l', '\\.nhsw-section-break--xl']) {
      expect(block(css, selector), selector).not.toMatch(/border-bottom/);
    }
  });
});
