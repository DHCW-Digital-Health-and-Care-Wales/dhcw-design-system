import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('example screenshot boxed variant', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe('@use "components/content/example-screenshot";');
  });

  it('makes the figure a white box with 16px of padding', () => {
    const boxed = block(css, '\\.nhsw-example-screenshot--boxed');
    expect(boxed).toMatch(/background-color:\s*#ffffff/);
    expect(boxed).toMatch(/padding:\s*16px/);
  });

  it('has 24px of padding from the tablet breakpoint', () => {
    expect(css).toMatch(/@media \(min-width: 40\.0625em\)\s*\{\s*\.nhsw-example-screenshot--boxed\s*\{[^}]*padding:\s*24px/);
  });

  it('shows the image as a block with no border or outline, so the caption sits underneath without a gap', () => {
    const image = block(css, '\\.nhsw-example-screenshot--boxed \\.nhsw-example-screenshot__image');
    expect(image).toMatch(/display:\s*block/);
    expect(image).toMatch(/border:\s*0/);
    expect(image).toMatch(/outline:\s*0/);
  });

  it('leaves the standard screenshot as it was: no background and no padding', () => {
    const standard = block(css, '\\.nhsw-example-screenshot');
    expect(standard).not.toMatch(/background/);
    expect(standard).not.toMatch(/padding/);
  });
});
