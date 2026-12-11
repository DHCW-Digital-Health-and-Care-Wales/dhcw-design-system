'use strict';

// Builds the browser scripts. The source is in src/js; this writes each script
// as it is and minified into dist/ (published to npm and attached to GitHub
// releases) and preview/dist/ (served by the docs site). Neither folder is
// committed: CI and the release job build them.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SCRIPTS = ['nhsw-behaviours', 'nhsw-date-picker'];
const OUT_DIRS = ['dist', 'preview/dist'];

function outputs(name) {
  return OUT_DIRS.flatMap((dir) => [`${dir}/${name}.js`, `${dir}/${name}.min.js`]);
}

function buildScripts(root = ROOT, minify = require('esbuild').transformSync) {
  for (const name of SCRIPTS) {
    const source = path.join(root, 'src/js', `${name}.js`);
    if (!fs.existsSync(source)) throw new Error(`src/js/${name}.js is missing.`);
    const code = fs.readFileSync(source, 'utf8');
    const minified = minify(code, { minify: true, loader: 'js' }).code;
    for (const dir of OUT_DIRS) {
      fs.mkdirSync(path.join(root, dir), { recursive: true });
      fs.writeFileSync(path.join(root, dir, `${name}.js`), code);
      fs.writeFileSync(path.join(root, dir, `${name}.min.js`), minified);
    }
  }
}

if (require.main === module) {
  try {
    buildScripts();
    console.log('Built the scripts into dist/ and preview/dist/.');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { SCRIPTS, OUT_DIRS, outputs, buildScripts };
