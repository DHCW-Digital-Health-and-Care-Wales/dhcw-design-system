import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { contrastRatio } from '../support/contrast.js';

const tokens = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../../packages/web/src/tokens/colours.tokens.json'), 'utf8'));
const token = (name) => {
  const value = tokens[name].$value;
  const reference = value.match(/^\{([^}]+)\}$/);
  return reference ? token(reference[1]) : value;
};

// WCAG 2.2 SC 1.4.3 requires a 4.5:1 contrast ratio for normal-weight text
// (none of the pairs below qualify for the relaxed 3:1 "large text" threshold).
// Every hex value here is already pinned by its own component's CSS-compilation
// test (tag.test.js, panel.test.js, warning-text.test.js, action-link.test.js) —
// this suite only adds the WCAG contrast-ratio calculation on top of those
// already-verified colour pairs.
const AA_NORMAL_TEXT = 4.5;

describe('tag variants meet WCAG AA contrast (1.4.3)', () => {
  const coloured = ['grey', 'green', 'aqua-green', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow'];
  const variants = {
    'default (navy bg, white text)': ['nhsw-colour-tag-default-background', 'nhswales-exceptional-text-colour'],
    white: ['nhswales-page-background-white', 'nhswales-primary-text-colour'],
    ...Object.fromEntries(coloured.map((name) => [name, [`nhsw-colour-tag-${name}-background`, `nhsw-colour-tag-${name}-text`]])),
    'dhcw-blue (navy bg, white text)': ['nhsw-colour-tag-dhcw-blue-background', 'nhswales-exceptional-text-colour'],
  };

  it.each(Object.entries(variants))('%s text/background pair is >= 4.5:1', (name, [bg, text]) => {
    expect(contrastRatio(token(bg), token(text))).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});

describe('panel text meets WCAG AA contrast (1.4.3)', () => {
  it('default (green) background against white text is >= 4.5:1', () => {
    expect(contrastRatio(token('nhsw-colour-panel-background'), token('nhswales-exceptional-text-colour'))).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });

  it('--navy background against white text is >= 4.5:1', () => {
    expect(contrastRatio('#1b365d', '#ffffff')).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});

describe('warning-text icon meets WCAG AA contrast (1.4.11 graphical object)', () => {
  it('default icon (navy circle, white glyph) is >= 4.5:1', () => {
    expect(contrastRatio('#1b365d', '#ffffff')).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });

  it('--reverse icon (white circle, navy glyph) is >= 4.5:1', () => {
    expect(contrastRatio('#ffffff', '#1b365d')).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});

describe('action-link text meets WCAG AA contrast (1.4.3)', () => {
  it('default (link-blue on white) is >= 4.5:1', () => {
    expect(contrastRatio('#005aa8', '#ffffff')).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });

  it('--reverse (white on navy) is >= 4.5:1', () => {
    expect(contrastRatio('#ffffff', '#1b365d')).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});
