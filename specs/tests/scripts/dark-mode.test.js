// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';
import { darkModeScss, DARK_TOKENS_FILE, DARK_MODE_FILE, DARK_MODE_SELECTOR } from '../../../packages/web/scripts/build-tokens.mjs';
import { contrastRatio } from '../support/contrast.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const normalise = (text) => text.replace(/^﻿/, '').replace(/\r\n/g, '\n');
const readText = (rel) => normalise(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const readJson = (rel) => JSON.parse(readText(rel));
const named = (source) => Object.entries(source).filter(([name]) => !name.startsWith('$'));

const light = readJson('packages/web/src/tokens/colours.tokens.json');
const dark = readJson(`packages/web/src/tokens/${DARK_TOKENS_FILE}`);

// Sass drops the quotes from an attribute selector when it compiles it.
const COMPILED_SELECTOR = /\[data-nhsw-theme="?dark"?\]/;

const compile = (options = '') =>
  sass.compileString(`@use "packages/web/src" as nhsw${options ? ` with (${options})` : ''};`, { loadPaths: [ROOT] }).css;

// A token's value in the dark theme: its dark value if it has one, otherwise its
// light value, following aliases.
const darkValue = (name) => {
  const value = (dark[name] ?? light[name]).$value;
  const alias = value.match(/^\{([^}]+)\}$/);
  return alias ? darkValue(alias[1]) : value;
};

describe('the placeholder dark theme tokens', () => {
  it('says it is a placeholder', () => {
    expect(dark.$description).toMatch(/placeholder/i);
  });

  it('only changes colour tokens that exist, with 6-digit hex values', () => {
    for (const [name, token] of named(dark)) {
      expect(light[name], name).toBeDefined();
      expect(token.$value, name).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('keeps the yellow focus indicator and its dark text', () => {
    expect(dark['nhswales-focus-colour']).toBeUndefined();
    expect(dark['nhswales-focus-text-colour']).toBeUndefined();
  });

  it('keeps white text white, because it sits on dark fills in both themes', () => {
    expect(dark['nhswales-exceptional-text-colour']).toBeUndefined();
  });

  it('refuses a token that does not exist, or a value that is not a hex colour', () => {
    expect(() => darkModeScss(light, { 'nhsw-no-such-token': { $value: '#000000' } })).toThrow('is not a token');
    expect(() => darkModeScss(light, { 'nhswales-link-colour': { $value: 'blue' } })).toThrow('6-digit hex');
  });
});

describe('the generated dark mode Sass', () => {
  const committed = readText(`packages/web/src/tokens/${DARK_MODE_FILE}`);

  it('matches the JSON, so nobody edits one without the other', () => {
    expect(committed).toBe(darkModeScss(light, dark));
  });

  it('is forwarded with the other tokens, after the custom properties it overrides', () => {
    const index = readText('packages/web/src/tokens/_index.scss');
    expect(index.indexOf('@forward "dark-mode";')).toBeGreaterThan(index.indexOf('@forward "custom-properties";'));
  });

  it('is off by default', () => {
    expect(readText('packages/web/src/tokens/_options.scss')).toMatch(/^\$nhsw-dark-mode: false !default;$/m);
    expect(compile()).not.toContain('data-nhsw-theme');
  });

  it('adds the dark custom properties under the theme attribute when turned on', () => {
    const css = compile('$nhsw-dark-mode: true');
    expect(committed).toContain(`  ${DARK_MODE_SELECTOR} {`);
    expect(css).toMatch(COMPILED_SELECTOR);
    expect(css).toContain('color-scheme: dark;');
    for (const [name, token] of named(dark)) expect(css, name).toContain(`--${name}: ${token.$value};`);
  });

  it('declares the aliases again, so they follow the dark values wherever the attribute is set', () => {
    const css = compile('$nhsw-dark-mode: true');
    const block = css.slice(css.search(COMPILED_SELECTOR));
    for (const [name, token] of named(light)) {
      const alias = token.$value.match(/^\{([^}]+)\}$/);
      if (alias && !dark[name]) expect(block, name).toContain(`--${name}: var(--${alias[1]});`);
    }
  });

  it('needs the custom properties, so it adds nothing when they are turned off', () => {
    expect(compile('$nhsw-css-variables: false, $nhsw-dark-mode: true')).not.toContain('data-nhsw-theme');
  });
});

describe('the dark theme meets WCAG 2.2 AA contrast', () => {
  const text = [
    ['body text on the page', 'nhswales-primary-text-colour', 'nhswales-page-background-grey'],
    ['body text on a surface', 'nhswales-primary-text-colour', 'nhswales-page-background-white'],
    ['secondary text on a surface', 'nhswales-secondary-text-colour', 'nhswales-page-background-white'],
    ['links on a surface', 'nhswales-link-colour', 'nhswales-page-background-white'],
    ['visited links on a surface', 'nhswales-link-visited-colour', 'nhswales-page-background-white'],
    ['hovered links on a surface', 'nhswales-link-hover-colour', 'nhswales-page-background-white'],
    ['error text on a surface', 'nhsw-colour-input-invalid', 'nhswales-page-background-white'],
    ['white on the primary button', 'nhswales-exceptional-text-colour', 'nhswales-primary-button'],
    ['white on the delete button', 'nhswales-exceptional-text-colour', 'nhswales-delete-button'],
    ['white on the header', 'nhswales-exceptional-text-colour', 'nhsw-colour-site-header-background'],
    ['white on navy', 'nhswales-exceptional-text-colour', 'nhswales-page-background-blue'],
    ['white on the panel', 'nhswales-exceptional-text-colour', 'nhsw-colour-panel-background'],
    ['text on the footer', 'nhswales-primary-text-colour', 'nhsw-colour-site-footer-background'],
    ['text in a warning callout', 'nhswales-primary-text-colour', 'nhsw-colour-warning-callout-background'],
    ['dark text on the focus yellow', 'nhswales-focus-text-colour', 'nhswales-focus-colour'],
    ...['grey', 'green', 'aqua-green', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow'].map((tag) => [
      `${tag} tag`,
      `nhsw-colour-tag-${tag}-text`,
      `nhsw-colour-tag-${tag}-background`,
    ]),
  ];

  it.each(text)('%s is at least 4.5:1 (1.4.3)', (_, foreground, background) => {
    expect(contrastRatio(darkValue(foreground), darkValue(background))).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['input borders on a surface', 'nhswales-secondary-border-colour', 'nhswales-page-background-white'],
    ['the focus yellow on the page', 'nhswales-focus-colour', 'nhswales-page-background-grey'],
  ])('%s are at least 3:1 (1.4.11)', (_, foreground, background) => {
    expect(contrastRatio(darkValue(foreground), darkValue(background))).toBeGreaterThanOrEqual(3);
  });
});

describe('components pick tokens by role, so a theme can change them', () => {
  const stylesheets = fs.readdirSync(path.join(ROOT, 'packages/web/src/components'), { recursive: true }).filter((file) => file.endsWith('.scss'));

  it('use the text colour, not the page background, for white text and icons', () => {
    for (const file of stylesheets) {
      const scss = readText(`packages/web/src/components/${file}`);
      expect(scss, file).not.toMatch(/^\s*(color|fill):\s*c\.\$nhswales-page-background-white;/m);
    }
  });
});
