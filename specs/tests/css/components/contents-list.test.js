import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { compileProbe, block } from '../../support/compile-scss.js';
import { contrastRatio } from '../../support/contrast.js';

// nhswContentsList styles (story ST-001, ui-spec.md "Styles"). Asserts the values the
// spec decided, with token variables resolved to the values they end up as.

const projectRoot = path.resolve(import.meta.dirname, '../../../..');
const TABLET = '40\\.0625em';

// The declarations of `selector` inside `@media (min-width: <tablet>)`.
function fromTablet(css, selectorRegex) {
  const re = new RegExp(`@media \\(min-width: ${TABLET}\\) \\{\\s*${selectorRegex}\\s*\\{([^}]*)\\}`, 'g');
  return [...css.matchAll(re)].map((m) => m[1]).join('\n');
}

const hexIn = (declarations, property) => {
  const match = declarations.match(new RegExp(`(?:^|[\\s;])${property}:\\s*(#[0-9a-f]{6})`, 'i'));
  return match ? match[1].toLowerCase() : null;
};

const tokens = JSON.parse(fs.readFileSync(path.join(projectRoot, 'packages/web/src/tokens/colours.tokens.json'), 'utf8'));
const token = (name) => tokens[name].$value.toLowerCase();

describe('contents list styles', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe('@use "components/navigation/contents-list";');
  });

  describe('spacing', () => {
    it('leaves 24px below the contents list on mobile', () => {
      const root = block(css, '\\.nhsw-contents-list');
      expect(root).toMatch(/margin:\s*0 0 24px/);
    });

    it('leaves 40px below the contents list from tablet', () => {
      expect(fromTablet(css, '\\.nhsw-contents-list')).toMatch(/margin-bottom:\s*40px/);
    });

    it('resets the list: no bullets or numbers, no margin, no padding', () => {
      const list = block(css, '\\.nhsw-contents-list__list');
      expect(list).toMatch(/list-style:\s*none/);
      expect(list).toMatch(/(^|\s)margin:\s*0;/);
      expect(list).toMatch(/(^|\s)padding:\s*0;/);
    });

    it('indents each item 24px so the dash sits in the indent', () => {
      const item = block(css, '\\.nhsw-contents-list__item');
      expect(item).toMatch(/padding-left:\s*24px/);
      expect(item).toMatch(/position:\s*relative/);
    });

    it('keeps 8px between items, which the target size spacing exception depends on (A11Y-4)', () => {
      expect(block(css, '\\.nhsw-contents-list__item')).toMatch(/margin-bottom:\s*8px/);
    });

    it('has no gap after the last item', () => {
      expect(block(css, '\\.nhsw-contents-list__item:last-child')).toMatch(/margin-bottom:\s*0/);
    });
  });

  describe('text', () => {
    let body = '';
    let bodyTablet = '';

    beforeAll(() => {
      const typography = compileProbe('@use "components/content/typography";');
      body = block(typography, '\\.nhsw-body');
      bodyTablet = fromTablet(typography, '\\.nhsw-body');
    });

    const value = (decls, prop) => (decls.match(new RegExp(`(?:^|\\s)${prop}:\\s*([^;]+);`)) || [])[1];

    it('uses the same mobile font size and line height as .nhsw-body', () => {
      const item = block(css, '\\.nhsw-contents-list__item');
      expect(value(item, 'font-size')).toBe(value(body, 'font-size'));
      expect(value(item, 'line-height')).toBe(value(body, 'line-height'));
    });

    it('uses the same tablet font size and line height as .nhsw-body', () => {
      const item = fromTablet(css, '\\.nhsw-contents-list__item');
      expect(value(item, 'font-size')).toBe(value(bodyTablet, 'font-size'));
      expect(value(item, 'line-height')).toBe(value(bodyTablet, 'line-height'));
    });

    it('Long page names stay readable: a long unbroken word wraps rather than overflowing', () => {
      expect(block(css, '\\.nhsw-contents-list__item')).toMatch(/overflow-wrap:\s*break-word/);
    });
  });

  describe('the dash before each item', () => {
    it('is a text em dash with empty alternative text, so screen readers skip it where supported', () => {
      const dash = block(css, '\\.nhsw-contents-list__item::before');
      expect(dash).toMatch(/content:\s*("—"|"\\2014");/);
      expect(dash).toMatch(/content:\s*("—"|"\\2014")\s*\/\s*"";/);
    });

    it('is in the primary text colour', () => {
      expect(hexIn(block(css, '\\.nhsw-contents-list__item::before'), 'color')).toBe(token('nhswales-primary-text-colour'));
    });

    it('sits in the indent, so long names wrap in line after it rather than under it', () => {
      const dash = block(css, '\\.nhsw-contents-list__item::before');
      expect(dash).toMatch(/position:\s*absolute/);
      expect(dash).toMatch(/left:\s*0/);
    });
  });

  describe('links', () => {
    it('are link blue and underlined', () => {
      const link = block(css, '\\.nhsw-contents-list__link');
      expect(hexIn(link, 'color')).toBe(token('nhswales-link-colour'));
      expect(link).toMatch(/text-decoration:\s*underline/);
    });

    it('use the visited link colour once visited', () => {
      expect(hexIn(block(css, '\\.nhsw-contents-list__link:visited'), 'color')).toBe(token('nhswales-link-visited-colour'));
    });

    it('lose their underline on hover, and change to the hover colour', () => {
      const hover = block(css, '\\.nhsw-contents-list__link:hover');
      expect(hover).toMatch(/text-decoration:\s*none/);
      expect(hexIn(hover, 'color')).toBe(token('nhswales-link-hover-colour'));
    });

    it('use the active link colour while pressed', () => {
      expect(hexIn(block(css, '\\.nhsw-contents-list__link:active'), 'color')).toBe(token('nhswales-link-active-colour'));
    });

    it('Use the contents list with only a keyboard: focus is the DHCW yellow highlight with a dark 4px underline, as on the breadcrumb', () => {
      const focus = block(css, '\\.nhsw-contents-list__link:focus');
      expect(focus).toMatch(/outline:\s*none/);
      expect(hexIn(focus, 'background-color')).toBe(token('nhswales-focus-colour'));
      expect(hexIn(focus, 'color')).toBe(token('nhswales-focus-text-colour'));
      expect(focus).toMatch(/border-bottom:\s*max\(4px, 0\.25rem\) solid #212b32/);
      expect(focus).toMatch(/text-decoration:\s*none/);
    });

    it('focus comes after hover, so a focused link keeps the focus style when the pointer is over it', () => {
      expect(css.indexOf('.nhsw-contents-list__link:focus {')).toBeGreaterThan(css.indexOf('.nhsw-contents-list__link:hover {'));
    });
  });

  describe('the current page', () => {
    it('Tell which page I am on without relying on colour: the current page is bold (700)', () => {
      expect(block(css, '\\.nhsw-contents-list__current')).toMatch(/font-weight:\s*700/);
    });

    it('is in the primary text colour, not a link colour', () => {
      expect(hexIn(block(css, '\\.nhsw-contents-list__current'), 'color')).toBe(token('nhswales-primary-text-colour'));
    });
  });

  describe('contrast of the colour pairs the spec uses (WCAG 2.2 SC 1.4.3 and 1.4.11)', () => {
    const backgrounds = ['nhswales-page-background-grey', 'nhswales-page-background-white'];

    it.each(backgrounds)('link, visited, hover, active and current page text reach 4.5:1 on %s', (bg) => {
      const pairs = {
        link: hexIn(block(css, '\\.nhsw-contents-list__link'), 'color'),
        visited: hexIn(block(css, '\\.nhsw-contents-list__link:visited'), 'color'),
        hover: hexIn(block(css, '\\.nhsw-contents-list__link:hover'), 'color'),
        active: hexIn(block(css, '\\.nhsw-contents-list__link:active'), 'color'),
        current: hexIn(block(css, '\\.nhsw-contents-list__current'), 'color'),
      };
      for (const [name, colour] of Object.entries(pairs)) {
        expect(colour, `${name} colour not found`).toMatch(/^#[0-9a-f]{6}$/);
        expect(contrastRatio(colour, token(bg)), `${name} ${colour} on ${token(bg)}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it.each(backgrounds)('the dash reaches 3:1 on %s', (bg) => {
      const dash = hexIn(block(css, '\\.nhsw-contents-list__item::before'), 'color');
      expect(contrastRatio(dash, token(bg))).toBeGreaterThanOrEqual(3);
    });

    it('focused link text reaches 4.5:1 on the yellow focus background', () => {
      const focus = block(css, '\\.nhsw-contents-list__link:focus');
      expect(contrastRatio(hexIn(focus, 'color'), hexIn(focus, 'background-color'))).toBeGreaterThanOrEqual(4.5);
    });

    it.each(backgrounds)('the dark focus underline reaches 3:1 against %s', (bg) => {
      expect(contrastRatio(token('nhswales-focus-text-colour'), token(bg))).toBeGreaterThanOrEqual(3);
    });
  });

  describe('repository rules', () => {
    it('every selector is a .nhsw-contents-list class selector: no bare elements, ids or js- hooks', () => {
      const selectors = [...css.matchAll(/^\s*([^@{}\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
      expect(selectors.length).toBeGreaterThan(0);
      for (const selector of selectors) {
        for (const part of selector.split(',')) {
          expect(part.trim(), `selector "${part.trim()}"`).toMatch(/^\.nhsw-contents-list(__[a-z-]+)?(:[a-z-]+|::before)?$/);
        }
      }
    });

    it('has no !important and no BEM grandchildren', () => {
      expect(css).not.toContain('!important');
      expect(css).not.toMatch(/__[a-z-]+__/);
    });

    it('the source partial uses tokens: no hex colours and no raw px spacing', () => {
      const source = fs.readFileSync(path.join(projectRoot, 'packages/web/src/components/navigation/_contents-list.scss'), 'utf8');
      expect(source).not.toMatch(/#[0-9a-f]{3,6}\b/i);
      expect(source).not.toMatch(/(margin|padding|gap)[a-z-]*:\s*[^;]*\d+px/);
    });

    it('is part of the navigation group and the full library', () => {
      expect(compileProbe('@use "components/navigation";')).toContain('.nhsw-contents-list__current');
      expect(fs.readFileSync(path.join(projectRoot, 'preview/dist/nhsw.css'), 'utf8')).toContain('.nhsw-contents-list__current');
    });

  });

  describe('with $nhsw-page-styles set to false', () => {
    let withoutPageStyles = '';

    // Compiling the whole library is slow under load, so it gets its own generous timeout.
    beforeAll(() => {
      withoutPageStyles = compileProbe('@use "index" with ($nhsw-page-styles: false);');
    }, 60000);

    it('the contents list is still styled', () => {
      expect(block(withoutPageStyles, '\\.nhsw-contents-list__item')).toMatch(/padding-left:\s*24px/);
      expect(block(withoutPageStyles, '\\.nhsw-contents-list__current')).toMatch(/font-weight:\s*700/);
    });
  });
});
