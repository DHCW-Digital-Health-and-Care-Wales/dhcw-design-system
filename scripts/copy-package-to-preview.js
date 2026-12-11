'use strict';

// Copies the package's built CSS and JavaScript from packages/web/dist into
// preview/dist, where the docs site serves them. Copies whatever has been built,
// so it can run after build:css, build:js or both.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FROM = 'packages/web/dist';
const TO = 'preview/dist';
const FILES = [
  'nhsw.css',
  'nhsw.css.map',
  'nhsw.min.css',
  'nhsw-behaviours.js',
  'nhsw-behaviours.min.js',
  'nhsw-date-picker.js',
  'nhsw-date-picker.min.js',
];

function copyToPreview(root = ROOT) {
  fs.mkdirSync(path.join(root, TO), { recursive: true });
  const copied = [];
  for (const name of FILES) {
    const source = path.join(root, FROM, name);
    if (!fs.existsSync(source)) continue;
    fs.copyFileSync(source, path.join(root, TO, name));
    copied.push(name);
  }
  return copied;
}

if (require.main === module) {
  const copied = copyToPreview();
  console.log(copied.length ? `Copied ${copied.join(', ')} into ${TO}.` : `Nothing built in ${FROM} yet.`);
}

module.exports = { FROM, TO, FILES, copyToPreview };
