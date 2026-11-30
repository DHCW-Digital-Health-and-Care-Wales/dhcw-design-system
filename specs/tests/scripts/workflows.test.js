// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const load = (rel) => loadYaml(read(rel));

const release = load('.github/workflows/release.yml');
const ci = load('.github/workflows/ci.yml');
const steps = release.jobs.release.steps;
const step = (name) => steps.find((s) => s.name === name);

const DIST_FILES = [
  'dist/nhsw.css',
  'dist/nhsw.min.css',
  'dist/nhsw-behaviours.js',
  'dist/nhsw-behaviours.min.js',
  'dist/nhsw-date-picker.js',
  'dist/nhsw-date-picker.min.js',
  'dist/nhsw-nunjucks-components.zip',
];

describe('Release workflow', () => {
  const inputs = release.on.workflow_dispatch.inputs;

  it('offers pre-release bumps as well as patch, minor and major', () => {
    expect(inputs.bump.options).toEqual(['patch', 'minor', 'major', 'prepatch', 'preminor', 'premajor', 'prerelease']);
    expect(step('Bump version').run).toContain('--preid=rc');
  });

  it('does not publish to npm unless asked to: the choice defaults to none', () => {
    expect(inputs.publish_npm.options).toEqual(['none', 'dry-run', 'publish']);
    expect(inputs.publish_npm.default).toBe('none');
  });

  it('can request an id token for npm provenance, and writes to the repo for the tag', () => {
    expect(release.permissions).toEqual({ contents: 'write', 'id-token': 'write' });
  });

  it('points the Node setup at the npm registry', () => {
    expect(step('Setup Node').with['registry-url']).toBe('https://registry.npmjs.org');
  });

  it('builds the npm package files before the release, and publishes last', () => {
    const names = steps.map((s) => s.name);
    expect(names.indexOf('Prepare npm package files')).toBeGreaterThan(names.indexOf('Build JS'));
    expect(names.indexOf('Prepare npm package files')).toBeLessThan(names.indexOf('Commit version bump'));
    expect(names[names.length - 1]).toBe('Publish to npm');
  });

  it('commits the compiled files in dist with the version bump, so a tagged install gets current styles', () => {
    const run = step('Commit version bump').run;
    for (const file of DIST_FILES) {
      expect(run, file).toContain(file);
    }
  });

  it('marks a version with a hyphen as a GitHub pre-release', () => {
    expect(step('Create GitHub release').with.prerelease).toContain("contains(steps.version.outputs.version, '-')");
  });

  describe('Publish to npm step', () => {
    const publish = step('Publish to npm');

    it('only runs when publishing was chosen', () => {
      expect(publish.if).toContain("inputs.publish_npm != 'none'");
    });

    it('authenticates by trusted publishing: no stored token, and an npm new enough to use the id token', () => {
      expect(publish.env).toBeUndefined();
      expect(read('.github/workflows/release.yml')).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN/);
      const update = step('Update npm for trusted publishing');
      expect(update.run).toContain('npm install -g npm@^11.5.1');
      expect(update.if).toBe(publish.if);
      expect(steps.indexOf(update)).toBe(steps.indexOf(publish) - 1);
    });

    it('publishes pre-releases to the rc tag and everything else to latest, publicly', () => {
      expect(publish.run).toContain('TAG=rc');
      expect(publish.run).toContain('TAG=latest');
      expect(publish.run).toContain('--access public');
      expect(publish.run).toContain('npm publish');
    });

    it('adds provenance only for a public repository, and --dry-run for a dry run', () => {
      expect(publish.run).toMatch(/github\.event\.repository\.private[^\n]*false[^\n]*--provenance/);
      expect(publish.run).toMatch(/inputs\.publish_npm[^\n]*dry-run[^\n]*--dry-run/);
    });
  });

  it('has no comments, as the pipeline files are kept comment-free', () => {
    expect(read('.github/workflows/release.yml')).not.toMatch(/^\s*#/m);
  });
});

describe('CI workflow', () => {
  it('checks the npm package builds on every run', () => {
    const run = ci.jobs.test.steps.find((s) => s.name === 'Check npm package').run;
    expect(run).toContain('prepare-npm-package.js');
    expect(run).toContain('npm pack --dry-run');
  });

  it('runs all the tests through the report script, shows the report in the job summary and uploads it, even when tests fail', () => {
    const steps = ci.jobs.test.steps;
    expect(steps.find((s) => s.run === 'npm run report:tests')).toBeTruthy();
    const summary = steps.find((s) => s.name === 'Add report to job summary');
    expect(summary.if).toBe('always()');
    expect(summary.run).toContain('GITHUB_STEP_SUMMARY');
    const upload = steps.find((s) => s.uses && s.uses.startsWith('actions/upload-artifact'));
    expect(upload.if).toBe('always()');
    expect(upload.with.path).toBe('test-reports/');
  });

  it('publishes to npm only from the auto-release job, which waits for the tests and runs on pushes to main', () => {
    expect(ci.jobs.test.steps.some((s) => /npm publish(?![^\n]*--dry-run)/.test(s.run || ''))).toBe(false);
    const job = ci.jobs['auto-release'];
    expect(job.needs).toBe('test');
    expect(job.if).toContain("github.event_name == 'push'");
    expect(job.if).toContain("github.ref == 'refs/heads/main'");
    expect(job.if).toContain("!contains(github.event.head_commit.message, 'chore(release):')");
  });

  it('has no comments, as the pipeline files are kept comment-free', () => {
    expect(read('.github/workflows/ci.yml')).not.toMatch(/^\s*#/m);
  });

  describe('auto-release job', () => {
    const autoSteps = ci.jobs['auto-release'].steps;
    const names = autoSteps.map((s) => s.name);

    it('publishes to npm last, after the GitHub release, by trusted publishing', () => {
      expect(names.slice(-3)).toEqual(['Create GitHub release', 'Update npm for trusted publishing', 'Publish to npm']);
      expect(ci.jobs['auto-release'].permissions).toEqual({ contents: 'write', 'id-token': 'write' });
      expect(autoSteps.find((s) => s.name === 'Setup Node').with['registry-url']).toBe('https://registry.npmjs.org');
      expect(autoSteps.find((s) => s.name === 'Update npm for trusted publishing').run).toContain('npm install -g npm@^11.5.1');
      const publish = autoSteps.find((s) => s.name === 'Publish to npm');
      expect(publish.run).toContain('--access public');
      expect(publish.run).toContain('npm publish');
      expect(publish.env).toBeUndefined();
      expect(read('.github/workflows/ci.yml')).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN/);
    });

    it('prepares the npm package files, including the logos, before publishing', () => {
      expect(names.indexOf('Copy built CSS into dist')).toBeLessThan(names.indexOf('Publish to npm'));
    });

    it('copies the built CSS into dist after building and before committing', () => {
      const copy = autoSteps.find((s) => s.name === 'Copy built CSS into dist');
      expect(copy.run).toContain('prepare-npm-package.js');
      expect(names.indexOf('Copy built CSS into dist')).toBeGreaterThan(names.indexOf('Build CSS and JS'));
      expect(names.indexOf('Copy built CSS into dist')).toBeLessThan(names.indexOf('Commit version bump'));
    });

    it('commits the compiled files in dist with the version bump, so a tagged install gets current styles', () => {
      const run = autoSteps.find((s) => s.name === 'Commit version bump').run;
      for (const file of DIST_FILES) {
        expect(run, file).toContain(file);
      }
    });
  });
});
