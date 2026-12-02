import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('code example boxed variant', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe('@use "components/content/code-example";');
  });

  it('puts the code in a grey area, with 16px of padding and 24px from the tablet breakpoint', () => {
    const boxed = block(css, '\\.nhsw-code-example--boxed');
    expect(boxed).toMatch(/padding:\s*16px/);
    expect(boxed).toMatch(/background-color:\s*#f0f4f5/);
    expect(css).toMatch(/@media \(min-width: 40\.0625em\)\s*\{\s*\.nhsw-code-example--boxed\s*\{[^}]*padding:\s*24px/);
  });

  it('draws the box like the basic card: white, with a 1px grey outline', () => {
    const box = block(css, '\\.nhsw-code-example--boxed \\.nhsw-code-example__box');
    expect(box).toMatch(/background-color:\s*#ffffff/);
    expect(box).toMatch(/border:\s*1px solid #d8dde0/);
    expect(box).toMatch(/padding:\s*16px/);
    expect(css).toMatch(/@media \(min-width: 40\.0625em\)\s*\{\s*\.nhsw-code-example--boxed \.nhsw-code-example__box\s*\{[^}]*padding:\s*24px/);
  });

  it('puts the copy button on its own line at the right of the box', () => {
    const copy = block(css, '\\.nhsw-code-example--boxed \\.nhsw-code-example__copy');
    expect(copy).toMatch(/display:\s*block/);
    expect(copy).toMatch(/margin:\s*0 0 16px auto/);
  });

  it('keeps the button hidden while it has the hidden attribute, which the script removes', () => {
    expect(block(css, '\\.nhsw-code-example--boxed \\.nhsw-code-example__copy\\[hidden\\]')).toMatch(/display:\s*none/);
  });

  it('lets long lines scroll sideways inside the box, with no grey bar or padding of its own', () => {
    const pre = block(css, '\\.nhsw-code-example--boxed pre');
    expect(pre).toMatch(/overflow-x:\s*auto/);
    expect(pre).toMatch(/padding:\s*0/);
    expect(pre).toMatch(/border-left:\s*0/);
    expect(pre).toMatch(/background:\s*none/);
  });

  it('uses the same monospace code style as the code viewer on the documentation site', () => {
    const code = block(css, '\\.nhsw-code-example--boxed code');
    expect(code).toMatch(/font-family:\s*"Fira Code"/);
    expect(code).toMatch(/font-variant-ligatures:\s*none/);
  });

  it('colours the highlighting the same as the code viewer does', () => {
    const viewer = compileProbe('@use "components/content/code-viewer";');
    for (const type of ['tag', 'attr', 'value', 'keyword', 'function', 'comment']) {
      const boxed = block(css, `\\.nhsw-code-example--boxed \\.nhsw-code-token--${type}`);
      const docs = block(viewer, `\\.nhsw-code-viewer \\.nhsw-code-token--${type}`);
      expect(boxed, type).not.toBe('');
      expect(boxed, type).toBe(docs);
    }
  });

  it('leaves the standard code example as it was: a grey block with a left bar', () => {
    const pre = block(css, '\\.nhsw-code-example pre');
    expect(pre).toMatch(/border-left:\s*4px solid/);
    expect(pre).toMatch(/background-color:\s*#f0f4f5/);
  });
});
