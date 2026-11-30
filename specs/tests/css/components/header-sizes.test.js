import { describe, it, expect } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('header logo, service name and search sizes', () => {
  const css = compileProbe(`@use "components/site/header";`);

  it('the logo is 3rem tall at every screen width', () => {
    expect(block(css, '\\.nhsw-site-header__logo img,\\s*\\.nhsw-site-header__logo svg')).toMatch(/height:\s*3rem/);
    expect(css).not.toMatch(/height:\s*(5|3\.5)rem/);
  });

  it('the service name is 19px at every screen width', () => {
    expect(block(css, '\\.nhsw-site-header__title')).toMatch(/font-size:\s*1\.1875rem/);
    expect(css).not.toMatch(/\.nhsw-site-header__title\s*\{[^}]*font-size:\s*(?!1\.1875rem)[\d.]+rem/);
  });

  it('the search box does not grow past a 208px input beside its button', () => {
    expect(block(css, '\\.nhsw-site-header__search')).toMatch(/flex:\s*0 1 16rem/);
  });
});
