import { describe, it, expect } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('hint margin-bottom matches the design system spec (16px)', () => {
  it('hint margin-bottom is 16px', () => {
    const css = compileProbe(`@use "components/forms/hint";`);
    const hint = block(css, '\\.nhsw-hint');
    expect(hint).toMatch(/margin-bottom:\s*16px/);
  });

  it('a hint after a standard label sits 8px above the field; m, l and xl labels keep 16px', () => {
    const css = compileProbe(`@use "components/forms/hint";`);
    const hint = block(css, ':where\\(\\.nhsw-label:not\\(\\.nhsw-label--m, \\.nhsw-label--l, \\.nhsw-label--xl\\)\\) \\+ \\.nhsw-hint');
    expect(hint).toMatch(/margin-bottom:\s*8px/);
  });

  it('hint text uses the secondary (grey) text colour', () => {
    const css = compileProbe(`@use "components/forms/hint";`);
    const hint = block(css, '\\.nhsw-hint');
    expect(hint).toMatch(/color:\s*#4c6272/);
  });
});
