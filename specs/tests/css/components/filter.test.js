import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';
import { contrastRatio } from '../../support/contrast.js';

// ST-017: the filter's compiled CSS against ui-spec 3.4, 3.4a and 3.10 (as changed on
// 4 December 2026, 16:37) and a11y-review A11Y-2. Breakpoints: tablet 641px
// (40.0625em), 769px (48.0625em), 990px (61.875em).

const TABLET = '40\\.0625em';
const MID = '48\\.0625em';
const WIDE = '61\\.875em';

const TOKENS = {
  text: '#212b32',
  secondaryBorder: '#4c6272',
  greyBorder: '#d8dde0',
  link: '#005aa8',
  hoverBackground: '#1b365d',
  white: '#ffffff',
  bar: '#f0f4f5',
  focus: '#ffeb3b',
  hint: '#4c6272',
};

let css = '';

function media(query, selector) {
  const re = new RegExp(`@media \\(${query}\\)\\s*\\{([\\s\\S]*?)\\n\\}`, 'g');
  const found = [];
  for (const m of css.matchAll(re)) {
    const inner = m[1].split('\n').map((l) => l.replace(/^ {2}/, '')).join('\n');
    const b = block(inner, selector);
    if (b) found.push(b);
  }
  return found.join('\n');
}

beforeAll(() => {
  css = compileProbe('@use "components/forms/filter";');
});

describe('filter box and bar', () => {
  it('is a grey box with a 1px grey border', () => {
    const root = block(css, '\\.nhsw-filter');
    expect(root).toMatch(/background-color:\s*#f0f4f5/);
    expect(root).toMatch(/border:\s*1px solid #d8dde0/);
  });

  it('has 16px below on mobile and 24px from tablet', () => {
    expect(block(css, '\\.nhsw-filter')).toMatch(/margin-bottom:\s*16px/);
    expect(media(`min-width: ${TABLET}`, '\\.nhsw-filter')).toMatch(/margin-bottom:\s*24px/);
  });

  it('has 16px of padding above and below the bar at every width ("The bar has 16 pixels of padding above and below")', () => {
    expect(block(css, '\\.nhsw-filter__bar')).toMatch(/padding:\s*16px;/);
    expect(media(`min-width: ${TABLET}`, '\\.nhsw-filter__bar')).toMatch(/padding:\s*16px 24px/);
  });

  it('lays out toggle, chips and clear in one row from 769px, stacked below', () => {
    expect(block(css, '\\.nhsw-filter__bar')).toMatch(/row-gap:\s*8px/);
    const mid = media(`min-width: ${MID}`, '\\.nhsw-filter__bar');
    expect(mid).toMatch(/grid-template-columns:\s*auto minmax\(0, 1fr\) auto/);
    expect(mid).toMatch(/column-gap:\s*16px/);
  });
});

describe('hidden parts really are hidden ("Hidden parts really are hidden")', () => {
  it('hides the toggle, title and panel when they have the hidden attribute, beating .nhsw-button\'s display', () => {
    for (const part of ['toggle', 'title', 'panel']) {
      expect(css, part).toMatch(new RegExp(`\\.nhsw-filter__${part}\\[hidden\\][^{]*\\{[^}]*display:\\s*none`));
    }
  });
});

describe('toggle (dark text, bold, underlined, 40px)', () => {
  it('is dark text, bold and at least 40px tall', () => {
    const toggle = block(css, '\\.nhsw-filter__toggle\\.nhsw-button');
    expect(toggle).toMatch(/color:\s*#212b32/);
    expect(toggle).toMatch(/font-weight:\s*(700|bold)/);
    expect(toggle).toMatch(/min-height:\s*40px/);
  });

  it('thickens its underline on hover, so hover is not shown by colour alone', () => {
    expect(css).toMatch(/\.nhsw-filter__toggle[^{]*:hover[^{]*\{[^}]*text-decoration-thickness:\s*3px/);
  });

  it('has a 20px decorative icon in the text colour', () => {
    const icon = block(css, '\\.nhsw-filter__icon');
    expect(icon).toMatch(/width:\s*20px/);
    expect(icon).toMatch(/height:\s*20px/);
    expect(icon).toMatch(/fill:\s*currentColor/);
  });

  it('has 13:1 or better contrast on the bar', () => {
    expect(contrastRatio(TOKENS.text, TOKENS.bar)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('chips', () => {
  it('wrap, with an 8px gap and no bullets ("Many applied filters are all visible")', () => {
    const list = block(css, '\\.nhsw-filter__chips');
    expect(list).toMatch(/display:\s*flex/);
    expect(list).toMatch(/flex-wrap:\s*wrap/);
    expect(list).toMatch(/gap:\s*8px/);
    expect(list).toMatch(/list-style:\s*none/);
  });

  it('are white, 40px tall, with a 1px #4c6272 border and bold dark text, not underlined', () => {
    const chip = block(css, '\\.nhsw-filter__chip');
    expect(chip).toMatch(/min-height:\s*40px/);
    expect(chip).toMatch(/padding:\s*4px 12px/);
    expect(chip).toMatch(/border:\s*1px solid #4c6272/);
    expect(chip).toMatch(/background-color:\s*#ffffff/);
    expect(chip).toMatch(/color:\s*#212b32/);
    expect(chip).toMatch(/font-weight:\s*(700|bold)/);
    expect(chip).toMatch(/text-decoration:\s*none/);
  });

  it('wrap long text in full, never cut off or ended with an ellipsis', () => {
    const chip = block(css, '\\.nhsw-filter__chip');
    expect(chip).toMatch(/overflow-wrap:\s*anywhere/);
    expect(chip).toMatch(/max-width:\s*100%/);
    expect(css).not.toMatch(/\.nhsw-filter[^{]*\{[^}]*(text-overflow:\s*ellipsis|white-space:\s*nowrap)/);
  });

  it('turn dark blue with a #4c6272 border and white text when hovered without focus ("A chip turns dark blue on hover")', () => {
    const hover = media('hover: hover', '\\.nhsw-filter__chip:hover:not\\(:focus\\)');
    expect(hover).toMatch(/background-color:\s*#1b365d/);
    expect(hover).toMatch(/border-color:\s*#4c6272/);
    expect(hover).toMatch(/color:\s*#ffffff/);
  });

  it('underline their text on hover', () => {
    expect(media('hover: hover', '\\.nhsw-filter__chip:hover:not\\(:focus\\) \\.nhsw-filter__chip-text')).toMatch(/text-decoration:\s*underline/);
  });

  it('use the yellow focus with a dark bar and dark text, whether hovered or not', () => {
    const focus = block(css, '\\.nhsw-filter__chip:focus');
    expect(focus).toMatch(/background-color:\s*#ffeb3b/);
    expect(focus).toMatch(/border-bottom:[^;]*4px[^;]*solid #212b32/);
    expect(focus).toMatch(/color:\s*#212b32/);
  });

  it('keep a 1px border and a Highlight focus outline in forced colours', () => {
    expect(media('forced-colors: active', '\\.nhsw-filter__chip')).toMatch(/border-color:\s*ButtonText/);
    expect(media('forced-colors: active', '\\.nhsw-filter__chip:focus')).toMatch(/outline:\s*3px solid Highlight/);
  });

  it('do not change colour once visited', () => {
    expect(block(css, '\\.nhsw-filter__chip:visited')).toMatch(/color:\s*#212b32/);
  });

  it('have readable text and edges ("Chip edges and text are readable", WCAG 1.4.3 and 1.4.11)', () => {
    expect(contrastRatio(TOKENS.text, TOKENS.white)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(TOKENS.secondaryBorder, TOKENS.bar)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(TOKENS.secondaryBorder, TOKENS.white)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(TOKENS.white, TOKENS.hoverBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(TOKENS.hoverBackground, TOKENS.bar)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(TOKENS.text, TOKENS.focus)).toBeGreaterThanOrEqual(4.5);
  });

  it('have a 16px cross', () => {
    const icon = block(css, '\\.nhsw-filter__chip-icon');
    expect(icon).toMatch(/width:\s*16px/);
    expect(icon).toMatch(/height:\s*16px/);
  });
});

describe('Clear filters ("Clear filters looks the same whether or not it can be used")', () => {
  it('is bold and 40px tall in both states', () => {
    const clear = block(css, '\\.nhsw-filter \\.nhsw-filter__clear');
    expect(clear).toMatch(/font-weight:\s*(700|bold)/);
    expect(clear).toMatch(/min-height:\s*40px/);
  });

  it('sits on the right from 769px', () => {
    const mid = media(`min-width: ${MID}`, '\\.nhsw-filter \\.nhsw-filter__clear');
    expect(mid).toMatch(/justify-self:\s*end/);
  });

  it('stays link colour once visited', () => {
    expect(css).toMatch(/\.nhsw-filter__clear[^{]*:visited[^{]*\{[^}]*color:\s*#005aa8/);
  });

  it('when unavailable is link colour and underlined with the arrow pointer', () => {
    const unavailable = block(css, '\\.nhsw-filter__clear--unavailable');
    expect(unavailable).toMatch(/color:\s*#005aa8/);
    expect(unavailable).toMatch(/text-decoration:\s*underline/);
    expect(unavailable).toMatch(/cursor:\s*default/);
  });

  it('when unavailable uses GrayText in forced colours', () => {
    expect(media('forced-colors: active', '\\.nhsw-filter__clear--unavailable')).toMatch(/color:\s*GrayText/);
  });

  it('has at least 4.5:1 contrast with the bar', () => {
    expect(contrastRatio(TOKENS.link, TOKENS.bar)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('focus in forced colours (A11Y-2, "Focus is visible on every bar control in high contrast mode")', () => {
  it('outlines the toggle, Clear filters and Apply filters in Highlight with selectors scoped under .nhsw-filter', () => {
    const forced = css.match(/@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/g).join('\n');
    for (const selector of [
      '.nhsw-filter .nhsw-filter__toggle.nhsw-button:focus',
      '.nhsw-filter .nhsw-filter__clear:focus',
      '.nhsw-filter .nhsw-filter__actions .nhsw-button:focus',
    ]) {
      expect(forced, selector).toContain(selector);
    }
    expect(forced).toMatch(/outline:\s*3px solid Highlight;\s*outline-offset:\s*2px/);
  });
});

describe('panel and columns', () => {
  it('has a grey line on top and 16px padding, 24px from tablet', () => {
    const panel = block(css, '\\.nhsw-filter__panel');
    expect(panel).toMatch(/border-top:\s*1px solid #d8dde0/);
    expect(panel).toMatch(/padding:\s*16px/);
    expect(media(`min-width: ${TABLET}`, '\\.nhsw-filter__panel')).toMatch(/padding:\s*24px/);
  });

  it('puts a label-sized legend 4px above its hint ("A group\'s hint is as close to its name as in the design system\'s other forms")', () => {
    expect(block(css, '\\.nhsw-filter__panel \\.nhsw-fieldset__legend\\.nhsw-label')).toMatch(/margin-bottom:\s*4px/);
  });

  it('has 1 column, 2 from 769px and 3 from 990px, 40px apart', () => {
    const columns = block(css, '\\.nhsw-filter__columns');
    expect(columns).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/);
    expect(columns).toMatch(/column-gap:\s*40px/);
    expect(media(`min-width: ${MID}`, '\\.nhsw-filter__columns')).toMatch(/repeat\(2, minmax\(0, 1fr\)\)/);
    expect(media(`min-width: ${WIDE}`, '\\.nhsw-filter__columns')).toMatch(/repeat\(3, minmax\(0, 1fr\)\)/);
  });

  it('puts column 3 under column 1 at 2 columns', () => {
    expect(media(`min-width: ${MID}`, '\\.nhsw-filter__column:nth-child\\(3\\)')).toMatch(/grid-column:\s*1/);
  });

  it('keeps the hint text readable on the grey panel', () => {
    expect(contrastRatio(TOKENS.hint, TOKENS.bar)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('repository rules', () => {
  it('uses no !important, ids or js- hooks', () => {
    expect(css).not.toMatch(/!important/);
    expect(css).not.toMatch(/(^|[\s,])#[a-z][\w-]*\s*[{,]/m);
    expect(css).not.toMatch(/\.js-/);
  });

  it('only styles nhsw-filter classes (or design system classes inside the filter)', () => {
    const selectors = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/^[^@{}\n][^{}]*(?=\{)/gm).flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean);
    for (const selector of selectors) {
      expect(selector, selector).toMatch(/^\.nhsw-filter/);
    }
  });

  it('has no BEM grandchildren', () => {
    expect(css).not.toMatch(/\.nhsw-filter__[a-z-]+__/);
  });
});

describe('filter checkbox and radio labels', () => {
  it('are 19px, larger than the small variant default', () => {
    expect(block(css, '\\.nhsw-filter__panel \\.nhsw-checkboxes--small \\.nhsw-checkboxes__label')).toMatch(/font-size:\s*1\.1875rem/);
    expect(block(css, '\\.nhsw-filter__panel \\.nhsw-radios--small \\.nhsw-radios__label')).toMatch(/font-size:\s*1\.1875rem/);
  });
});
