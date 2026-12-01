// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { levelOf, bump, nextVersion, latestTag, commitMessages, determine } = require('../../../scripts/next-version.js');

describe('levelOf: what a commit message means for the version', () => {
  it.each([
    ['feat: add a thing', 'minor'],
    ['feat(forms): add a thing', 'minor'],
    ['fix: correct a thing', 'patch'],
    ['fix(tabs): correct a thing', 'patch'],
    ['feat!: remove a thing', 'breaking'],
    ['fix(api)!: change a thing', 'breaking'],
    ['feat: add a thing\n\nBREAKING CHANGE: the old option is gone', 'breaking'],
    ['fix: tidy\n\nBREAKING-CHANGE: renamed', 'breaking'],
  ])('%j is %s', (message, level) => {
    expect(levelOf(message)).toBe(level);
  });

  it.each([
    'docs: update the guide',
    'docs(site): update the guide',
    'chore: tidy',
    'style: format',
    'refactor: restructure',
    'perf: speed up',
    'test: add a test',
    'build(deps): bump a package',
    'ci: change a workflow',
    'Merge pull request #33 from a/b',
    'Updated some files',
    'feat:',
  ])('%j does not cause a release', (message) => {
    expect(levelOf(message)).toBeNull();
  });

  it('ignores a breaking footer on a commit that is not a conventional commit', () => {
    expect(levelOf('Changed things\n\nBREAKING CHANGE: yes')).toBeNull();
  });
});

describe('bump', () => {
  it.each([
    ['1.4.2', 'patch', '1.4.3'],
    ['1.4.2', 'minor', '1.5.0'],
    ['1.4.2', 'breaking', '2.0.0'],
    ['0.1.123', 'patch', '0.1.124'],
    ['0.1.123', 'minor', '0.2.0'],
    ['0.1.123', 'breaking', '0.2.0'],
  ])('%s with a %s change becomes %s', (current, level, expected) => {
    expect(bump(current, level)).toBe(expected);
  });
});

describe('nextVersion', () => {
  it('takes the highest change since the last release', () => {
    expect(nextVersion('1.0.0', ['fix: a', 'feat: b', 'docs: c'])).toMatchObject({ release: true, version: '1.1.0' });
    expect(nextVersion('1.0.0', ['fix: a', 'docs: c'])).toMatchObject({ release: true, version: '1.0.1' });
    expect(nextVersion('1.0.0', ['feat: a', 'fix!: b'])).toMatchObject({ release: true, version: '2.0.0' });
  });

  it('does not release when nothing changes what users get', () => {
    const result = nextVersion('1.0.0', ['docs: a', 'build(deps): b', 'ci: c', 'chore: d', 'Merge pull request #1']);
    expect(result.release).toBe(false);
    expect(result.version).toBe('1.0.0');
  });

  it('does not release when there are no commits', () => {
    expect(nextVersion('1.0.0', []).release).toBe(false);
  });

  it('ignores earlier release commits', () => {
    expect(nextVersion('1.0.0', ['chore(release): v1.0.0 [skip ci]']).release).toBe(false);
  });

  it('uses a Release-As line, to start at 1.0.0', () => {
    const result = nextVersion('0.1.123', ['feat: a\n\n- detail\n\nRelease-As: 1.0.0']);
    expect(result).toMatchObject({ release: true, version: '1.0.0' });
  });

  it('reads Release-As in any case, from any commit', () => {
    expect(nextVersion('0.1.123', ['chore: x\n\nrelease-as: 1.0.0', 'fix: y']).version).toBe('1.0.0');
  });

  it('takes the most recent Release-As, so a newer commit can correct an older one (messages are newest first)', () => {
    expect(nextVersion('0.1.123', ['chore: newer\n\nRelease-As: 1.0.0', 'feat: older\n\nRelease-As: 1.0.1']).version).toBe('1.0.0');
  });

  it('ignores a Release-As that is not higher than the current version', () => {
    const result = nextVersion('1.0.0', ['fix: a\n\nRelease-As: 1.0.0']);
    expect(result).toMatchObject({ release: true, version: '1.0.1' });
  });

  it('only accepts plain x.y.z versions in Release-As', () => {
    expect(nextVersion('1.0.0', ['docs: a\n\nRelease-As: 2.0.0-rc.1']).release).toBe(false);
  });
});

describe('reading the git history', { timeout: 30000 }, () => {
  const run = (cwd, ...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });

  function repository(steps) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nhsw-version-'));
    run(cwd, 'init', '-q', '-b', 'main');
    run(cwd, 'config', 'user.email', 'test@example.com');
    run(cwd, 'config', 'user.name', 'Test');
    fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ version: '0.1.0' }));
    for (const step of steps) {
      if (step.tag) {
        run(cwd, 'tag', step.tag);
      } else {
        fs.appendFileSync(path.join(cwd, 'file.txt'), `${step.message}\n`);
        run(cwd, 'add', '-A');
        run(cwd, 'commit', '-q', '-m', step.message);
      }
    }
    return cwd;
  }

  const cleanup = (cwd) => fs.rmSync(cwd, { recursive: true, force: true });

  it('looks at the commits since the highest version tag, ignoring other tags', () => {
    const cwd = repository([
      { message: 'feat: first' },
      { tag: 'v0.1.9' },
      { tag: 'v0.1.10' },
      { tag: 'backup-pre-squash-main' },
      { message: 'fix: second' },
      { message: 'docs: third' },
    ]);
    try {
      expect(latestTag(cwd)).toBe('v0.1.10');
      expect(commitMessages('v0.1.10', cwd)).toEqual(['docs: third', 'fix: second']);
      expect(determine(cwd)).toMatchObject({ current: '0.1.10', release: true, version: '0.1.11' });
    } finally {
      cleanup(cwd);
    }
  });

  it('reads the version from package.json when there are no tags, and counts every commit', () => {
    const cwd = repository([{ message: 'feat: first' }]);
    try {
      expect(latestTag(cwd)).toBeNull();
      expect(determine(cwd)).toMatchObject({ current: '0.1.0', release: true, version: '0.2.0' });
    } finally {
      cleanup(cwd);
    }
  });

  it('finds a Release-As line in a multi-line commit message', () => {
    const cwd = repository([{ message: 'chore: start' }, { tag: 'v0.1.0' }, { message: 'feat: big change\n\n- one\n- two\n\nRelease-As: 1.0.0' }]);
    try {
      expect(determine(cwd)).toMatchObject({ release: true, version: '1.0.0' });
    } finally {
      cleanup(cwd);
    }
  });
});
