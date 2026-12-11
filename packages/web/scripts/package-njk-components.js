'use strict';

const fs = require('fs');
const path = require('path');
const { ZipArchive } = require('archiver');

const ROOT = path.join(__dirname, '..');
const COMPONENTS_SRC = path.join(ROOT, 'src', 'components');
const NUNJUCKS_CONFIG_SRC = path.join(ROOT, 'src', 'nunjucks.config.js');
const OUT_DIR = path.join(ROOT, 'dist');
const OUT_FILE = path.join(OUT_DIR, 'nhsw-nunjucks-components.zip');

function packageReadme(version) {
  return `# NHSW Nunjucks components v${version}

Every NHSW component as a Nunjucks macro (one per component, under
\`components/<name>/macro.njk\`), styled after the GOV.UK/NHS.UK frontend
libraries. These macros only render markup — you'll also need:

- The NHSW Sass build (\`nhsw.css\`) loaded on the page, for styles.
- \`nhsw-behaviours.js\` loaded on the page, for interactivity — character
  count, conditionally revealed content, tabs, the expander, file upload
  status, and the session-timeout countdown all depend on it. The date
  picker needs \`nhsw-date-picker.js\` separately. Both ship from the same
  release as this package.

## Use with your own Nunjucks setup

Point your FileSystemLoader's search path at the extracted \`components/\`
directory, then import whatever you need:

\`\`\`js
const nunjucks = require('nunjucks');
nunjucks.configure('components', { autoescape: true });
\`\`\`

\`\`\`njk
{% from "button/macro.njk" import nhswButton %}
{{ nhswButton({ text: "Continue", classes: "nhsw-button--primary" }) }}
\`\`\`

Or pull every macro in at once with \`{% import "all-components.njk" as nhsw %}\`.

## Use the bundled loader

\`nunjucks.config.js\` is the same environment config this library's own
tests use — copy it alongside \`components/\` and call
\`configure({ ... }).renderString(...)\` / \`.render(...)\`.

## Docs

Every component's params and worked examples are documented in its
\`<name>.yaml\` file, and \`components/README.md\` covers the shared
conventions (form-group wrapping, label/hint/error composition, the
maxlength/character-count contract, etc).
`;
}

function findNjkComponentDirs() {
  return fs
    .readdirSync(COMPONENTS_SRC, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => fs.existsSync(path.join(COMPONENTS_SRC, name, 'macro.njk')));
}

function main({ outFile = OUT_FILE } = {}) {
  const { version } = require(path.join(ROOT, 'package.json'));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outFile);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`Wrote ${path.relative(ROOT, outFile)} (${archive.pointer()} bytes)`);
      resolve(outFile);
    });
    archive.on('warning', reject);
    archive.on('error', reject);

    archive.pipe(output);
    for (const name of findNjkComponentDirs()) {
      archive.directory(path.join(COMPONENTS_SRC, name), `components/${name}`);
    }
    archive.file(path.join(COMPONENTS_SRC, 'all-components.njk'), { name: 'components/all-components.njk' });
    archive.file(path.join(COMPONENTS_SRC, 'README.md'), { name: 'components/README.md' });
    archive.file(NUNJUCKS_CONFIG_SRC, { name: 'nunjucks.config.js' });
    archive.append(packageReadme(version), { name: 'README.md' });
    archive.finalize();
  });
}

module.exports = { findNjkComponentDirs, packageReadme, main };

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
