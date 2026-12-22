import { describe, it, expect } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('error-message margin-bottom matches the design system spec (16px)', () => {
  it('error-message margin-bottom is 16px', () => {
    const css = compileProbe(`@use "components/forms/error-message";`);
    const error = block(css, '\\.nhsw-error-message');
    expect(error).toMatch(/margin-bottom:\s*16px/);
  });

  it('error-message text is the red invalid colour', () => {
    const css = compileProbe(`@use "components/forms/error-message";`);
    const error = block(css, '\\.nhsw-error-message');
    expect(error).toMatch(/color:\s*#d5281b/);
  });

  it('an error message with the hidden attribute stays hidden, despite display: block, so it can be revealed only when needed', () => {
    const css = compileProbe(`@use "components/forms/error-message";`);
    expect(block(css, '\\.nhsw-error-message\\[hidden\\]')).toMatch(/display:\s*none/);
  });
});
