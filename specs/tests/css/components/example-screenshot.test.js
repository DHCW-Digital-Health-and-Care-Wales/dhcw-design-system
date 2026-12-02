import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('example screenshot boxed variant', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe('@use "components/content/example-screenshot";');
  });

  it('makes the figure a white box with 8px of padding', () => {
    const boxed = block(css, '\\.nhsw-example-screenshot--boxed');
    expect(boxed).toMatch(/background-color:\s*#ffffff/);
    expect(boxed).toMatch(/padding:\s*8px/);
  });

  it('shrinks the box to fit its image, so the padding is 8px on every side', () => {
    const boxed = block(css, '\\.nhsw-example-screenshot--boxed');
    expect(boxed).toMatch(/width:\s*fit-content/);
    expect(boxed).toMatch(/max-width:\s*100%/);
  });

  it('keeps 8px of padding at every breakpoint', () => {
    expect(css).not.toMatch(/@media[^{]*\{\s*\.nhsw-example-screenshot--boxed\s*\{/);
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
