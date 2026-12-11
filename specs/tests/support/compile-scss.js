import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';

const projectRoot = path.resolve(import.meta.dirname, '../../..');

const tokenValues = new Map();
for (const set of ['colours', 'typography', 'spacing']) {
  const source = JSON.parse(fs.readFileSync(path.join(projectRoot, 'packages', 'web', 'src', 'tokens', `${set}.tokens.json`), 'utf8'));
  for (const [name, token] of Object.entries(source)) {
    if (!name.startsWith('$')) tokenValues.set(name, token.$value);
  }
}

function tokenValue(name) {
  const value = tokenValues.get(name);
  const reference = typeof value === 'string' ? value.match(/^\{([^}]+)\}$/) : null;
  return reference ? tokenValue(reference[1]) : value;
}

/**
 * The compiled CSS points components at custom properties, for example
 * `color: var(--nhswales-link-colour)`. This swaps each one that names a token
 * for that token's value, so a test can assert on the colour or size a rule ends
 * up with. Pass the CSS through `rawCss` only when a test is about the variables.
 */
export function resolveTokenVariables(css) {
  return css.replace(/var\(--([a-z0-9-]+)\)/g, (whole, name) => (tokenValues.has(name) ? String(tokenValue(name)) : whole));
}

export function compileSource(file) {
  return resolveTokenVariables(sass.compile(path.join(projectRoot, file)).css);
}

/**
 * Compiles an inline SCSS snippet with loadPaths pointed at src/, so a probe
 * can @use the real token/component partials without needing a file on disk.
 * Token variables are swapped for their values. Used to assert on a token's or mixin's actual resolved CSS output, rather
 * than grep-ing the full compiled nhsw.css for a substring.
 */
export function compileProbe(scssBody) {
  return resolveTokenVariables(sass.compileString(scssBody, { loadPaths: [path.join(projectRoot, 'packages', 'web', 'src')] }).css);
}

export function readCustomProperty(css, name) {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  return match ? match[1].trim() : null;
}

/**
 * Extracts the declaration block of the first rule whose selector matches
 * `selectorRegex` at the start of a line (so e.g. `.foo::before` doesn't
 * accidentally match a `.bar + .foo::before` combinator rule instead).
 */
export function block(css, selectorRegex) {
  const match = css.match(new RegExp(`^${selectorRegex}\\s*\\{([^}]*)\\}`, 'm'));
  return match ? match[1] : '';
}
