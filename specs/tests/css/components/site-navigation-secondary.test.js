import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('site navigation: secondary variant', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe(`@use "components/site/header";`);
  });

  it('is transparent with a thin grey rule along the bottom', () => {
    const rule = block(css, '\\.nhsw-site-header__nav--secondary');
    expect(rule).toMatch(/background-color:\s*transparent/);
    expect(rule).toMatch(/box-shadow:\s*inset 0 -2px 0 0 #d8dde0/);
  });

  it('uses regular-weight links without underlines', () => {
    const rule = block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-link');
    expect(rule).toMatch(/font-weight:\s*400/);
    expect(rule).toMatch(/text-decoration:\s*none/);
  });

  it('marks the current item with dark text and a link-blue bar', () => {
    const rule = block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-link--current');
    expect(rule).toMatch(/box-shadow:\s*inset 0 -4px 0 0 #005aa8/);
    expect(rule).toMatch(/color:\s*#212b32/);
  });

  it('outlines the badge in dark blue', () => {
    expect(block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-badge')).toMatch(/border-color:\s*#004281/);
  });

  it('lines the badge up with the label, 8px after it, at the 16px body-small size', () => {
    expect(block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-link')).toMatch(/align-items:\s*center/);
    const badge = block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-badge');
    expect(badge).toMatch(/margin:\s*0 0 0 8px/);
    expect(badge).toMatch(/font-size:\s*1rem/);
    expect(badge).toMatch(/line-height:\s*1\b/);
  });

  it('has no background on the overflow menu', () => {
    expect(block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__menu-list')).toMatch(/background-color:\s*transparent/);
  });

  it('recolours a link to #7c2855 on hover with no underline', () => {
    const hover = block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-link:hover');
    expect(hover).toMatch(/color:\s*#7c2855/);
    expect(hover).toMatch(/text-decoration:\s*none/);
  });

  it('paints the focus highlight on the whole link, not just the label', () => {
    const focus = block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-link:focus');
    expect(focus).toMatch(/background-color:\s*#ffeb3b/);
    expect(focus).toMatch(/box-shadow:\s*inset 0 -4px 0 0 #212b32/);
    const span = block(css, '\\.nhsw-site-header__nav--secondary \\.nhsw-site-header__nav-link:focus span');
    expect(span).toMatch(/background-color:\s*transparent/);
  });
});
