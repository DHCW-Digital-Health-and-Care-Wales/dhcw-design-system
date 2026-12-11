// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { LOGOS, COPIES, REQUIRED, absoluteLinks, copyBuiltAssets, missingFiles } = require('../../../packages/web/scripts/prepare-npm-package.js');

const ROOT = path.resolve(import.meta.dirname, '../../..');
const WEB = path.join(ROOT, 'packages/web');
const pkg = JSON.parse(fs.readFileSync(path.join(WEB, 'package.json'), 'utf8'));
const repository = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

describe('the repository is an npm workspace, with the package in packages/web', () => {
  it('has a private root that publishes nothing itself', () => {
    expect(repository.private).toBe(true);
    expect(repository.name).not.toBe(pkg.name);
    expect(repository.workspaces).toEqual(['packages/*']);
    expect(repository.scripts.prepublishOnly).toBeUndefined();
  });

  it('publishes the package under its existing name', () => {
    expect(pkg.name).toBe('dhcw-design-system');
  });

  it('keeps the dependency overrides at the root, where npm reads them', () => {
    expect(repository.overrides).toBeDefined();
    expect(pkg.overrides).toBeUndefined();
  });

  it('declares the tools the package build needs in the package', () => {
    for (const tool of ['sass', 'esbuild', 'style-dictionary', 'archiver']) {
      expect(pkg.devDependencies[tool], tool).toBeDefined();
      expect(repository.devDependencies[tool], tool).toBeUndefined();
    }
  });

  it('links the package into the lockfile as a workspace', () => {
    const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
    expect(lock.packages['node_modules/dhcw-design-system']).toEqual({ resolved: 'packages/web', link: true });
    expect(lock.packages['packages/web'].version).toBe(pkg.version);
  });
});

describe('package.json is ready to publish to npm', () => {
  it('is public, MIT licensed and published with public access', () => {
    expect(pkg.private).toBeUndefined();
    expect(pkg.license).toBe('MIT');
    expect(pkg.publishConfig).toEqual({ access: 'public' });
  });

  it('names the repository, homepage and issue tracker', () => {
    expect(pkg.repository.url).toContain('DHCW-Digital-Health-and-Care-Wales/dhcw-design-system');
    expect(pkg.repository.directory).toBe('packages/web');
    expect(pkg.homepage).toContain('dhcw-design-system');
    expect(pkg.bugs.url).toContain('/issues');
  });

  it('only ships the source, the built files and the licences, not the docs site, tests or build output', () => {
    expect(pkg.files).toContain('src');
    expect(pkg.files).toContain('dist/nhsw.min.css');
    expect(pkg.files).toContain('LICENSE');
    expect(pkg.files).toContain('LICENSE-CONTENT.md');
    for (const excluded of ['preview', 'specs', 'node_modules', 'test-results', '.github']) {
      expect(pkg.files.some((f) => f === excluded || f.startsWith(`${excluded}/`)), excluded).toBe(false);
    }
  });

  it('points Sass and CSS consumers at the entry files', () => {
    expect(pkg.sass).toBe('src/index.scss');
    expect(pkg.style).toBe('dist/nhsw.min.css');
    expect(fs.existsSync(path.join(WEB, pkg.sass))).toBe(true);
  });

  it('ships the logos the header examples use, copied from the preview site, with the licence that restricts them', () => {
    expect(LOGOS).toEqual(['nhsw-logo.svg', 'nhsw-logo-dark.svg', 'dhcw-icon.svg', 'dhcw-icon-white.svg']);
    for (const name of LOGOS) {
      expect(pkg.files).toContain(`dist/assets/${name}`);
      expect(COPIES).toContainEqual([`preview/assets/${name}`, `dist/assets/${name}`]);
      expect(fs.existsSync(path.join(ROOT, 'preview/assets', name)), name).toBe(true);
    }
    expect(pkg.files).toContain('LICENSE-CONTENT.md');
  });

  it('includes every logo that a header code sample points at', () => {
    const page = fs.readFileSync(path.join(ROOT, 'preview/components/header.html'), 'utf8');
    const samples = [...page.matchAll(/\{% capture (?:html|njk)_sample %\}([\s\S]*?)\{% endcapture %\}/g)].map((match) => match[1]).join('');
    const used = [...new Set([...samples.matchAll(/\/assets\/([a-z-]+\.svg)/g)].map((match) => match[1]))];

    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !LOGOS.includes(name))).toEqual([]);
  });

  it('checks the package files exist before publishing, and can build them', () => {
    expect(pkg.scripts.prepublishOnly).toContain('prepare-npm-package.js --check');
    expect(pkg.scripts['build:npm']).toBe('npm run build && node scripts/prepare-npm-package.js');
    expect(pkg.scripts.build).toBe('npm run build:css && npm run build:js');
    expect(repository.scripts['build:npm']).toBe('npm run build:npm -w dhcw-design-system');
  });

  it('every file in the package list is one the prepare script promises', () => {
    for (const file of pkg.files.filter((f) => f.startsWith('dist/'))) {
      expect(REQUIRED, file).toContain(file);
    }
  });
});

describe('prepare-npm-package script', () => {
  const temporary = (run) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'npm-package-'));
    try {
      run(path.join(dir, 'repository'), path.join(dir, 'repository/packages/web'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };

  it('copies the logos, README and licences from the repository into the package', () => {
    expect(COPIES).toEqual(expect.arrayContaining([['README.md', 'README.md'], ['LICENSE', 'LICENSE'], ['LICENSE-CONTENT.md', 'LICENSE-CONTENT.md']]));
    temporary((repository, web) => {
      fs.mkdirSync(web, { recursive: true });
      fs.writeFileSync(path.join(web, 'package.json'), JSON.stringify({ version: '2.0.0', repository: { url: 'git+https://github.com/o/r.git' } }));
      for (const [from] of COPIES) {
        fs.mkdirSync(path.dirname(path.join(repository, from)), { recursive: true });
        fs.writeFileSync(path.join(repository, from), `from ${from}`);
      }
      copyBuiltAssets(web, repository);
      for (const [from, to] of COPIES) {
        expect(fs.readFileSync(path.join(web, to), 'utf8')).toBe(`from ${from}`);
      }
    });
  });

  it('says which file is missing from the repository', () => {
    temporary((repository, web) => {
      fs.mkdirSync(web, { recursive: true });
      fs.writeFileSync(path.join(web, 'package.json'), JSON.stringify({ version: '2.0.0', repository: { url: 'git+https://github.com/o/r.git' } }));
      expect(() => copyBuiltAssets(web, repository)).toThrow('preview/assets/nhsw-logo.svg is missing from the repository.');
    });
  });

  it('reports every missing file in an empty folder', () => {
    temporary((repository) => {
      fs.mkdirSync(repository, { recursive: true });
      expect(missingFiles(repository)).toEqual(REQUIRED);
    });
  });

  it("points the README's relative links at GitHub, at the release tag, so they work on npm", () => {
    const markdown = [
      'See [the components](packages/web/src/components/) and [decisions](decisions/README.md).',
      'Keep [the site](https://example.org/x), [a section](#install), [mail](mailto:a@b.c) and [root](/x) as they are.',
    ].join('\n');
    expect(absoluteLinks(markdown, 'git+https://github.com/o/r.git', '2.0.0')).toBe(
      [
        'See [the components](https://github.com/o/r/blob/v2.0.0/packages/web/src/components/) and [decisions](https://github.com/o/r/blob/v2.0.0/decisions/README.md).',
        'Keep [the site](https://example.org/x), [a section](#install), [mail](mailto:a@b.c) and [root](/x) as they are.',
      ].join('\n'),
    );
  });

  it('links every relative README link to a file that exists in the repository', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    const targets = [...readme.matchAll(/\]\((?![a-z][a-z0-9+.-]*:|#|\/)([^)\s#]+)/gi)].map((match) => match[1]);
    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) expect(fs.existsSync(path.join(ROOT, target)), target).toBe(true);
  });

  it('keeps the copies out of git', () => {
    const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split(/\r?\n/);
    for (const [, to] of COPIES.filter(([, to]) => !to.startsWith('dist/'))) expect(ignore, to).toContain(`/packages/web/${to}`);
  });
});
