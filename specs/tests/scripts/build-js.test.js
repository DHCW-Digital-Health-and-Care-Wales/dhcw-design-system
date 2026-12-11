// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { SCRIPTS, OUT_DIRS, buildScripts } = require('../../../packages/web/scripts/build-js.js');
const { FROM, TO, FILES, copyToPreview } = require('../../../scripts/copy-package-to-preview.js');

const ROOT = path.resolve(import.meta.dirname, '../../..');
const WEB = path.join(ROOT, 'packages/web');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const web = readJson(path.join(WEB, 'package.json'));
const repository = readJson(path.join(ROOT, 'package.json'));

const temporary = (run) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-js-'));
  try {
    run(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

describe('the browser scripts are built from the package source', () => {
  it('keeps the source of every script in packages/web/src/js', () => {
    for (const name of SCRIPTS) {
      expect(fs.existsSync(path.join(WEB, 'src/js', `${name}.js`)), name).toBe(true);
    }
  });

  it('builds them with the package build script, run from the repository root through the workspace', () => {
    expect(web.scripts['build:js']).toBe('node scripts/build-js.js');
    expect(repository.scripts['build:js']).toBe('npm run build:js -w dhcw-design-system && node scripts/copy-package-to-preview.js');
  });

  it('writes each script as it is and minified into the package dist folder only', () => {
    expect(OUT_DIRS).toEqual(['dist']);
    temporary((root) => {
      fs.mkdirSync(path.join(root, 'src/js'), { recursive: true });
      for (const name of SCRIPTS) fs.writeFileSync(path.join(root, 'src/js', `${name}.js`), `source ${name}`);
      buildScripts(root, (code) => ({ code: `min ${code}` }));
      for (const name of SCRIPTS) {
        expect(fs.readFileSync(path.join(root, 'dist', `${name}.js`), 'utf8')).toBe(`source ${name}`);
        expect(fs.readFileSync(path.join(root, 'dist', `${name}.min.js`), 'utf8')).toBe(`min source ${name}`);
      }
    });
  });

  it('says which script is missing', () => {
    temporary((root) => {
      expect(() => buildScripts(root, (code) => ({ code }))).toThrow('src/js/nhsw-behaviours.js is missing.');
    });
  });
});

describe('the docs site gets the built files from the package', () => {
  it('copies from the package dist folder into preview/dist', () => {
    expect([FROM, TO]).toEqual(['packages/web/dist', 'preview/dist']);
    expect(FILES).toEqual(expect.arrayContaining(['nhsw.css', 'nhsw.min.css', 'nhsw-behaviours.min.js', 'nhsw-date-picker.js']));
  });

  it('copies whatever has been built, and skips the rest', () => {
    temporary((root) => {
      fs.mkdirSync(path.join(root, FROM), { recursive: true });
      fs.writeFileSync(path.join(root, FROM, 'nhsw.css'), 'built css');
      expect(copyToPreview(root)).toEqual(['nhsw.css']);
      expect(fs.readFileSync(path.join(root, TO, 'nhsw.css'), 'utf8')).toBe('built css');
      expect(fs.existsSync(path.join(root, TO, 'nhsw-behaviours.js'))).toBe(false);
    });
  });

  it('runs after the CSS is built, before the search index', () => {
    expect(repository.scripts['build:css']).toBe(
      'npm run build:css -w dhcw-design-system && node scripts/copy-package-to-preview.js && node scripts/build-search-index.js',
    );
  });
});

describe('built files are not committed', () => {
  it('ignores the package dist folder', () => {
    const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split(/\r?\n/);
    expect(ignore).toContain('/packages/web/dist/');
  });

  it('tracks nothing under any dist folder outside the docs site', () => {
    let tracked;
    try {
      tracked = execFileSync('git', ['ls-files', 'dist', 'packages/web/dist'], { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch {
      return; // not a git checkout, e.g. an unpacked npm package
    }
    expect(tracked).toBe('');
  });
});
