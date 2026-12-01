// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const load = (rel) => loadYaml(read(rel));

const ci = load('.github/workflows/ci.yml');
const pkg = JSON.parse(read('package.json'));

const DIST_FILES = [
  'dist/nhsw.css',
  'dist/nhsw.min.css',
  'dist/nhsw-behaviours.js',
  'dist/nhsw-behaviours.min.js',
  'dist/nhsw-date-picker.js',
  'dist/nhsw-date-picker.min.js',
  'dist/nhsw-nunjucks-components.zip',
];

const stepNamed = (job, name) => job.steps.find((s) => s.name === name);

describe('CI workflow: tests', () => {
  it('checks the npm package builds on every run', () => {
    const run = stepNamed(ci.jobs.test, 'Check npm package').run;
    expect(run).toContain('prepare-npm-package.js');
    expect(run).toContain('npm pack --dry-run');
  });

  it('runs all the tests through the report script, shows the report in the job summary and uploads it, even when tests fail', () => {
    const steps = ci.jobs.test.steps;
    expect(steps.find((s) => s.run === 'npm run report:tests')).toBeTruthy();
    const summary = stepNamed(ci.jobs.test, 'Add report to job summary');
    expect(summary.if).toBe('always()');
    expect(summary.run).toContain('GITHUB_STEP_SUMMARY');
    const upload = steps.find((s) => s.uses && s.uses.startsWith('actions/upload-artifact'));
    expect(upload.if).toBe('always()');
    expect(upload.with.path).toBe('test-reports/');
  });

  it('has no comments, as the pipeline files are kept comment-free', () => {
    expect(read('.github/workflows/ci.yml')).not.toMatch(/^\s*#/m);
  });
});

describe('semantic versioning with release-please', () => {
  const config = JSON.parse(read('release-please-config.json'));
  const manifest = JSON.parse(read('.release-please-manifest.json'));
  const root = config.packages['.'];

  it('has no manual release workflow and no release on every merge, which could publish a version of its own', () => {
    expect(fs.existsSync(path.join(ROOT, '.github/workflows/release.yml'))).toBe(false);
    expect(ci.jobs['auto-release']).toBeUndefined();
    expect(read('.github/workflows/ci.yml')).not.toMatch(/npm version/);
  });

  it('releases the root npm package, with v-prefixed tags and a changelog', () => {
    expect(root['release-type']).toBe('node');
    expect(root['include-v-in-tag']).toBe(true);
    expect(root['include-component-in-tag']).toBe(false);
    expect(root['changelog-path']).toBe('CHANGELOG.md');
  });

  it('versions releases below 1.0.0 as minor for a feature or a breaking change, and has no effect from 1.0.0', () => {
    expect(root['bump-minor-pre-major']).toBe(true);
    expect(root['bump-patch-for-minor-pre-major']).toBe(false);
  });

  it('does not fix the next version in the config, which would hold every later release at it', () => {
    expect(root['release-as']).toBeUndefined();
  });

  it('starts from the version in package.json', () => {
    expect(manifest['.']).toBe(pkg.version);
  });

  describe('release-please job', () => {
    const job = ci.jobs['release-please'];
    const run = job.steps.find((s) => s.uses && s.uses.startsWith('googleapis/release-please-action@'));

    it('waits for the tests and only runs for pushes to main', () => {
      expect(job.needs).toBe('test');
      expect(job.if).toContain("github.event_name == 'push'");
      expect(job.if).toContain("github.ref == 'refs/heads/main'");
    });

    it('uses the config and manifest in the repository', () => {
      expect(run.with['config-file']).toBe('release-please-config.json');
      expect(run.with['manifest-file']).toBe('.release-please-manifest.json');
      expect(fs.existsSync(path.join(ROOT, run.with['config-file']))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, run.with['manifest-file']))).toBe(true);
    });

    it('uses the RELEASE_PLEASE_TOKEN secret, so tests run on the release pull request, and falls back to the default token', () => {
      expect(run.with.token).toContain('secrets.RELEASE_PLEASE_TOKEN');
      expect(run.with.token).toContain('github.token');
    });

    it('can write releases, issues and pull requests, and cannot publish to npm', () => {
      expect(job.permissions).toEqual({ contents: 'write', issues: 'write', 'pull-requests': 'write' });
    });

    it('passes on whether a release or a pull request was created, and where', () => {
      for (const output of ['release_created', 'tag_name', 'prs_created', 'pr_branch']) {
        expect(Object.keys(job.outputs), output).toContain(output);
      }
    });
  });

  describe('update-dist job', () => {
    const job = ci.jobs['update-dist'];

    it('only runs when release-please created or updated a pull request', () => {
      expect(job.needs).toBe('release-please');
      expect(job.if).toContain('prs_created');
    });

    it('works on the release pull request branch, so a tagged install gets current styles', () => {
      const checkout = job.steps.find((s) => s.uses && s.uses.startsWith('actions/checkout'));
      expect(checkout.with.ref).toContain('pr_branch');
    });

    it('builds, then commits the compiled files in dist', () => {
      const names = job.steps.map((s) => s.name);
      const copy = stepNamed(job, 'Copy built CSS into dist');
      expect(copy.run).toContain('prepare-npm-package.js');
      expect(names.indexOf('Copy built CSS into dist')).toBeGreaterThan(names.indexOf('Build CSS and JS'));
      expect(names.indexOf('Copy built CSS into dist')).toBeLessThan(names.indexOf('Commit rebuilt dist files'));
      const commit = stepNamed(job, 'Commit rebuilt dist files').run;
      for (const file of DIST_FILES) expect(commit, file).toContain(file);
    });

    it('cannot publish', () => {
      expect(job.permissions).toEqual({ contents: 'write' });
      expect(JSON.stringify(job)).not.toMatch(/npm publish/);
    });
  });

  describe('publish job', () => {
    const job = ci.jobs.publish;
    const names = job.steps.map((s) => s.name);

    it('only runs when release-please created a release, and builds the tagged commit', () => {
      expect(job.needs).toBe('release-please');
      expect(job.if).toContain('release_created');
      const checkout = job.steps.find((s) => s.uses && s.uses.startsWith('actions/checkout'));
      expect(checkout.with.ref).toContain('tag_name');
    });

    it('is the only job that publishes to npm', () => {
      for (const [name, other] of Object.entries(ci.jobs)) {
        if (name === 'publish') continue;
        expect(JSON.stringify(other), name).not.toMatch(/npm publish/);
      }
      expect(stepNamed(job, 'Publish to npm').run).toContain('npm publish');
    });

    it('publishes last, publicly, by trusted publishing: no stored token, and an npm new enough to use the id token', () => {
      expect(names[names.length - 1]).toBe('Publish to npm');
      expect(job.permissions).toEqual({ contents: 'write', 'id-token': 'write' });
      expect(stepNamed(job, 'Setup Node').with['registry-url']).toBe('https://registry.npmjs.org');
      expect(stepNamed(job, 'Update npm for trusted publishing').run).toContain('npm install -g npm@^11.5.1');
      const publish = stepNamed(job, 'Publish to npm');
      expect(publish.run).toContain('--access public');
      expect(publish.env).toBeUndefined();
      expect(read('.github/workflows/ci.yml')).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN/);
    });

    it('adds provenance only for a public repository', () => {
      expect(stepNamed(job, 'Publish to npm').run).toMatch(/github\.event\.repository\.private[^\n]*false[^\n]*--provenance/);
    });

    it('prepares the npm package files, including the logos, before publishing', () => {
      expect(names.indexOf('Copy built CSS into dist')).toBeLessThan(names.indexOf('Publish to npm'));
    });

    it('attaches the built files to the GitHub release', () => {
      const upload = stepNamed(job, 'Upload release files');
      expect(upload.run).toContain('gh release upload');
      expect(upload.run).toContain('dist/nhsw-nunjucks-components.zip');
      expect(upload.run).toContain('preview/dist/nhsw.min.css');
    });
  });

  it('only cancels superseded runs for pull requests, so a push to main cannot stop a release part way', () => {
    expect(ci.concurrency['cancel-in-progress']).toContain("github.event_name == 'pull_request'");
  });

  it('serialises the release jobs, so two runs never change the same release at once', () => {
    for (const name of ['release-please', 'update-dist', 'publish']) {
      expect(ci.jobs[name].concurrency, name).toEqual({ group: 'release', 'cancel-in-progress': false });
    }
  });
});
