import { describe, it, expect } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('hero spacing is the default for every hero', () => {
  const css = compileProbe(`@use "components/site/header";`);

  it('has 48px above and below', () => {
    expect(block(css, '\\.nhsw-site-header__hero')).toMatch(/padding:\s*3rem 0;/);
  });

  it('has 24px under its title and 32px under its text', () => {
    expect(block(css, '\\.nhsw-site-header__hero-title')).toMatch(/margin:\s*0 0 1\.5rem/);
    expect(block(css, '\\.nhsw-site-header__hero-text')).toMatch(/margin:\s*0 0 2rem/);
  });

  it('keeps that spacing in the large hero', () => {
    expect(css).not.toMatch(/\.nhsw-site-header__hero--large[^{]*\{[^}]*(padding|margin)/);
  });
});
