// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const config = loadYaml(fs.readFileSync(path.join(ROOT, '.github/dependabot.yml'), 'utf8'));
const byEcosystem = (name) => config.updates.find((update) => update['package-ecosystem'] === name);

describe('Dependabot version updates', () => {
  it('uses configuration version 2', () => {
    expect(config.version).toBe(2);
  });

  it.each([
    ['npm', 'package.json'],
    ['bundler', 'Gemfile'],
    ['github-actions', '.github/workflows'],
  ])('keeps %s up to date, from a file or folder that exists', (ecosystem, source) => {
    const update = byEcosystem(ecosystem);
    expect(update, ecosystem).toBeDefined();
    expect(update.directory).toBe('/');
    expect(fs.existsSync(path.join(ROOT, source)), source).toBe(true);
  });

  it('checks every ecosystem on a schedule, with a limit on open pull requests', () => {
    for (const update of config.updates) {
      expect(update.schedule.interval, update['package-ecosystem']).toMatch(/^(daily|weekly|monthly)$/);
      expect(typeof update['open-pull-requests-limit'], update['package-ecosystem']).toBe('number');
    }
  });

  it('groups routine updates, so they do not arrive as a flood of pull requests', () => {
    for (const update of config.updates) {
      expect(Object.keys(update.groups).length, update['package-ecosystem']).toBeGreaterThan(0);
    }
  });

  it('leaves major versions out of the groups, so breaking changes are reviewed on their own', () => {
    for (const ecosystem of ['npm', 'bundler']) {
      for (const group of Object.values(byEcosystem(ecosystem).groups)) {
        expect(group['update-types'] ?? [], ecosystem).not.toContain('major');
      }
    }
  });

  it('writes conventional commit messages with a scope', () => {
    for (const update of config.updates) {
      expect(update['commit-message'].prefix, update['package-ecosystem']).toMatch(/^(build|ci|chore)$/);
      expect(update['commit-message'].include, update['package-ecosystem']).toBe('scope');
    }
  });
});
