// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const load = (rel) => loadYaml(read(rel));

const ci = load('.github/workflows/ci.yml');

const DIST_FILES = [
  'packages/web/dist/nhsw.css',
  'packages/web/dist/nhsw.min.css',
  'packages/web/dist/nhsw-behaviours.js',
  'packages/web/dist/nhsw-behaviours.min.js',
  'packages/web/dist/nhsw-date-picker.js',
  'packages/web/dist/nhsw-date-picker.min.js',
  'packages/web/dist/nhsw-nunjucks-components.zip',
];

const stepNamed = (job, name) => job.steps.find((s) => s.name === name);

describe('CI workflow: tests', () => {
  it('checks the npm package builds on every run', () => {
    const run = stepNamed(ci.jobs.test, 'Check npm package').run;
    expect(run).toBe('node packages/web/scripts/prepare-npm-package.js && npm pack --dry-run -w dhcw-design-system');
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

  it('only cancels superseded runs for pull requests, so a push to main cannot stop a release part way', () => {
    expect(ci.concurrency['cancel-in-progress']).toContain("github.event_name == 'pull_request'");
  });
});

describe('releasing on every push to main, with a version worked out from the commit messages', () => {
  it('has no release pull request, no manual release workflow and no release token', () => {
    expect(fs.existsSync(path.join(ROOT, '.github/workflows/release.yml'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'release-please-config.json'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, '.release-please-manifest.json'))).toBe(false);
    expect(read('.github/workflows/ci.yml')).not.toMatch(/release-please|RELEASE_PLEASE/i);
  });

  it('works out the next version with the script in the repository', () => {
    expect(fs.existsSync(path.join(ROOT, 'scripts/next-version.js'))).toBe(true);
    expect(stepNamed(ci.jobs.version, 'Work out the version').run).toBe('node scripts/next-version.js');
  });

  describe('version job', () => {
    const job = ci.jobs.version;

    it('waits for the tests, and only runs for pushes to main that are not a release commit', () => {
      expect(job.needs).toBe('test');
      expect(job.if).toContain("github.event_name == 'push'");
      expect(job.if).toContain("github.ref == 'refs/heads/main'");
      expect(job.if).toContain("!contains(github.event.head_commit.message, 'chore(release):')");
    });

    it('reads the whole history and the tags, because the version comes from the commits since the last tag', () => {
      const checkout = job.steps.find((s) => s.uses && s.uses.startsWith('actions/checkout'));
      expect(checkout.with['fetch-depth']).toBe(0);
    });

    it('passes on whether to release, and which version', () => {
      expect(Object.keys(job.outputs)).toEqual(expect.arrayContaining(['release', 'version']));
    });

    it('cannot write to the repository or publish', () => {
      expect(job.permissions).toBeUndefined();
      expect(JSON.stringify(job)).not.toMatch(/npm publish|git push/);
    });
  });

  describe('release job', () => {
    const job = ci.jobs.release;
    const names = job.steps.map((s) => s.name);

    it('only runs when the version job decided there is something to release', () => {
      expect(job.needs).toBe('version');
      expect(job.if).toContain('release');
      expect(job.if).toContain("'true'");
    });

    it('sets the version it was given on the package, without making a tag of its own yet', () => {
      expect(stepNamed(job, 'Set version').run).toBe('npm version "$VERSION" --no-git-tag-version -w dhcw-design-system');
    });

    it('builds the compiled files and copies them into dist before attaching them to the release', () => {
      const prepare = stepNamed(job, 'Prepare the npm package');
      expect(prepare.run).toBe('node packages/web/scripts/prepare-npm-package.js');
      expect(names.indexOf('Prepare the npm package')).toBeGreaterThan(names.indexOf('Build CSS and JS'));
      expect(names.indexOf('Prepare the npm package')).toBeLessThan(names.indexOf('Create GitHub release'));
    });

    it('commits only the new version, not the compiled files, then tags it and pushes', () => {
      const run = stepNamed(job, 'Commit version bump').run;
      expect(run).toContain('git add packages/web/package.json package-lock.json');
      expect(run).not.toContain('dist/');
      expect(run).toContain('chore(release): v$VERSION [skip ci]');
      expect(run).toContain('git tag');
      expect(run).toContain('git push origin HEAD:main');
    });

    it('creates the GitHub release with the built files, before publishing', () => {
      const release = stepNamed(job, 'Create GitHub release');
      expect(release.uses).toMatch(/^softprops\/action-gh-release@/);
      for (const file of [...DIST_FILES, 'packages/web/dist/nhsw.css.map']) expect(release.with.files, file).toContain(file);
      expect(release.with.files).not.toContain('preview/dist/');
      expect(release.with.files).not.toMatch(/^dist\//m);
      expect(names.indexOf('Create GitHub release')).toBeLessThan(names.indexOf('Publish to npm'));
    });

    it('is the only job that writes to the repository or publishes to npm', () => {
      for (const [name, other] of Object.entries(ci.jobs)) {
        if (name === 'release') continue;
        expect(JSON.stringify(other), name).not.toMatch(/npm publish|git push/);
      }
    });

    it('publishes last, publicly, by trusted publishing: no stored token, and an npm new enough to use the id token', () => {
      expect(names[names.length - 1]).toBe('Publish to npm');
      expect(job.permissions).toEqual({ contents: 'write', 'id-token': 'write' });
      expect(stepNamed(job, 'Setup Node').with['registry-url']).toBe('https://registry.npmjs.org');
      expect(stepNamed(job, 'Update npm for trusted publishing').run).toContain('npm install -g npm@^11.5.1');
      const publish = stepNamed(job, 'Publish to npm');
      expect(publish.run).toContain('--access public');
      expect(publish.run).toContain('npm publish -w dhcw-design-system');
      expect(publish.env).toBeUndefined();
      expect(read('.github/workflows/ci.yml')).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN/);
    });

    it('adds provenance only for a public repository', () => {
      expect(stepNamed(job, 'Publish to npm').run).toMatch(/github\.event\.repository\.private[^\n]*false[^\n]*--provenance/);
    });
  });

  it('serialises the version and release jobs, so two runs never release at the same time', () => {
    for (const name of ['version', 'release']) {
      expect(ci.jobs[name].concurrency, name).toEqual({ group: 'release', 'cancel-in-progress': false });
    }
  });
});
