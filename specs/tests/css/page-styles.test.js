import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { compileProbe } from '../support/compile-scss.js';

const declarations = (css, selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...css.matchAll(new RegExp(`^${escaped}\\s*\\{([^}]*)\\}`, 'gm'))].map((match) => match[1]).join('\n');
};

describe('page styles on html and body', () => {
  let withPageStyles = '';
  let withoutPageStyles = '';

  beforeAll(() => {
    withPageStyles = compileProbe('@use "index";');
    withoutPageStyles = compileProbe('@use "index" with ($nhsw-page-styles: false);');
  });

  describe('by default, as before', () => {
    it('sets the root font size on html', () => {
      expect(declarations(withPageStyles, 'html')).toMatch(/font-size:\s*1rem/);
    });

    it('removes the body margin, sets the text style and the grey page background', () => {
      const body = declarations(withPageStyles, 'body');
      expect(body).toMatch(/margin:\s*0/);
      expect(body).toMatch(/font-family:\s*Roboto/);
      expect(body).toMatch(/background-color:\s*#f0f4f5/);
    });
  });

  describe('with $nhsw-page-styles set to false', () => {
    it('leaves out every bare html and body rule', () => {
      expect(withoutPageStyles).not.toMatch(/^html\b/m);
      expect(withoutPageStyles).not.toMatch(/^body\b/m);
    });

    it('still styles the rest of the library', () => {
      expect(withoutPageStyles).toMatch(/^\.nhsw-button\b/m);
      expect(withoutPageStyles).toMatch(/^\.nhsw-h1\b/m);
    });
  });

  describe.each([
    ['with the option on', () => withPageStyles],
    ['with the option off', () => withoutPageStyles],
  ])('the template classes, %s', (label, css) => {
    it('nhsw-template on html sets the root font size', () => {
      expect(declarations(css(), '.nhsw-template')).toMatch(/font-size:\s*1rem/);
    });

    it('nhsw-template__body on body gives the same margin, text style and background as the bare body rule', () => {
      const body = declarations(css(), '.nhsw-template__body');
      expect(body).toMatch(/margin:\s*0/);
      expect(body).toMatch(/font-family:\s*Roboto/);
      expect(body).toMatch(/background-color:\s*#f0f4f5/);
    });
  });

  it('is documented in the README, with the option name and both classes', () => {
    const readme = fs.readFileSync(path.resolve(import.meta.dirname, '../../../README.md'), 'utf8');
    expect(readme).toContain('$nhsw-page-styles');
    expect(readme).toContain('nhsw-template');
    expect(readme).toContain('nhsw-template__body');
  });
});
