// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { SCRIPTS, buildScripts } = require('../../../scripts/build-js.js');

const ROOT = path.resolve(import.meta.dirname, '../../..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

describe('the browser scripts are built from src/js', () => {
  it('keeps the source of every script in src/js', () => {
    for (const name of SCRIPTS) {
      expect(fs.existsSync(path.join(ROOT, 'src/js', `${name}.js`)), name).toBe(true);
    }
  });

  it('builds them with the build script', () => {
    expect(pkg.scripts['build:js']).toBe('node scripts/build-js.js');
  });

  it('writes each script as it is and minified into dist and preview/dist', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-js-'));
    try {
      fs.mkdirSync(path.join(root, 'src/js'), { recursive: true });
      for (const name of SCRIPTS) fs.writeFileSync(path.join(root, 'src/js', `${name}.js`), `source ${name}`);
      buildScripts(root, (code) => ({ code: `min ${code}` }));
      for (const name of SCRIPTS) {
        for (const dir of ['dist', 'preview/dist']) {
          expect(fs.readFileSync(path.join(root, dir, `${name}.js`), 'utf8')).toBe(`source ${name}`);
          expect(fs.readFileSync(path.join(root, dir, `${name}.min.js`), 'utf8')).toBe(`min source ${name}`);
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('says which script is missing', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-js-'));
    try {
      expect(() => buildScripts(root, (code) => ({ code }))).toThrow('src/js/nhsw-behaviours.js is missing.');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('built files are not committed', () => {
  it('ignores the whole dist folder', () => {
    const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split(/\r?\n/);
    expect(ignore).toContain('/dist/');
  });

  it('tracks nothing under dist', () => {
    let tracked;
    try {
      tracked = execFileSync('git', ['ls-files', 'dist'], { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch {
      return; // not a git checkout, e.g. an unpacked npm package
    }
    expect(tracked).toBe('');
  });
});
