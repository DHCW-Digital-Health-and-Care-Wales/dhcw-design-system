'use strict';

// Gets the package ready for `npm publish`. `npm run build` puts the CSS and
// JavaScript in dist/; this copies in the logos from the docs site, and the
// README and licences from the repository root, which the package shares.
// None of these copies is committed. Run with --check to only verify that every
// file the package promises is present (this is what prepublishOnly does).

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const REPOSITORY = path.join(ROOT, '..', '..');

const LOGOS = ['nhsw-logo.svg', 'nhsw-logo-dark.svg', 'dhcw-icon.svg', 'dhcw-icon-white.svg'];

// [from, relative to the repository root; to, relative to the package]
const COPIES = [
  ...LOGOS.map((name) => [`preview/assets/${name}`, `dist/assets/${name}`]),
  ['README.md', 'README.md'],
  ['LICENSE', 'LICENSE'],
  ['LICENSE-CONTENT.md', 'LICENSE-CONTENT.md'],
];

const REQUIRED = [
  'dist/nhsw.css',
  'dist/nhsw.css.map',
  'dist/nhsw.min.css',
  'dist/nhsw-behaviours.js',
  'dist/nhsw-behaviours.min.js',
  'dist/nhsw-date-picker.js',
  'dist/nhsw-date-picker.min.js',
  ...LOGOS.map((name) => `dist/assets/${name}`),
  'src/index.scss',
  'LICENSE',
  'LICENSE-CONTENT.md',
  'README.md',
];

// The README is written for the repository, so its relative links point at
// repository paths. On npm they would resolve against the package folder, so
// the package's copy links to the same files on GitHub, at this release's tag.
function absoluteLinks(markdown, repositoryUrl, version) {
  const base = `${repositoryUrl.replace(/^git\+/, '').replace(/\.git$/, '')}/blob/v${version}/`;
  return markdown.replace(/(\]\()(?![a-z][a-z0-9+.-]*:|#|\/)([^)\s]+)(\))/gi, (_, open, target, close) => `${open}${base}${target}${close}`);
}

function copyBuiltAssets(root = ROOT, repository = REPOSITORY) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  for (const [from, to] of COPIES) {
    const source = path.join(repository, from);
    if (!fs.existsSync(source)) throw new Error(`${from} is missing from the repository.`);
    fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
    if (from === 'README.md') {
      fs.writeFileSync(path.join(root, to), absoluteLinks(fs.readFileSync(source, 'utf8'), pkg.repository.url, pkg.version));
    } else {
      fs.copyFileSync(source, path.join(root, to));
    }
  }
}

function missingFiles(root = ROOT) {
  return REQUIRED.filter((file) => !fs.existsSync(path.join(root, file)));
}

function main(argv = process.argv.slice(2)) {
  if (!argv.includes('--check')) copyBuiltAssets();
  const missing = missingFiles();
  if (missing.length) {
    throw new Error(`The npm package is missing: ${missing.join(', ')}. Run "npm run build:npm" in the repository root.`);
  }
  console.log('npm package files are ready.');
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { LOGOS, COPIES, REQUIRED, absoluteLinks, copyBuiltAssets, missingFiles, main };
