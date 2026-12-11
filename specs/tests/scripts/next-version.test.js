// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { LIBRARY_PATHS, touchesLibrary, levelOf, bump, nextVersion, latestTag, commitMessages, commits, determine } = require('../../../scripts/next-version.js');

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

describe('only changes to the library cause a release', () => {
  it('counts everything in the package folder, and where the package was before it moved there', () => {
    expect(LIBRARY_PATHS).toEqual(['packages/web/', 'src/']);
  });

  it('has nothing left in the old package folder, so only commits from before the move match it', () => {
    expect(fs.existsSync(path.resolve(import.meta.dirname, '../../../src'))).toBe(false);
  });

  it.each([
    [['packages/web/src/components/button/macro.njk'], true],
    [['packages/web/src/js/nhsw-behaviours.js'], true],
    [['packages/web/src/tokens/colours.tokens.json'], true],
    [['packages/web/scripts/build-js.js'], true],
    [['packages/web/package.json'], true],
    [['scripts/build-js.js'], false],
    [['src/components/actions/_button.scss'], true],
    [['packages/webby/file.js'], false],
    [['preview/components/buttons.html', 'packages/web/src/index.scss'], true],
    [['preview/components/buttons.html'], false],
    [['specs/tests/js/behaviours.test.js'], false],
    [['.github/workflows/ci.yml', 'README.md', 'package.json'], false],
    [['scripts/next-version.js'], false],
    [['srcs/file.scss', 'scripts/build-js.js.bak'], false],
    [[], false],
  ])('%j changes the library: %s', (files, expected) => {
    expect(touchesLibrary(files)).toBe(expected);
  });

  it('does not release for a feat or fix that only changes the docs site, tests or CI', () => {
    const result = nextVersion('1.0.0', [
      { message: 'feat(docs): add a page', files: ['preview/new-page.html'] },
      { message: 'fix(ci): correct a step', files: ['.github/workflows/ci.yml'] },
    ]);
    expect(result).toMatchObject({ release: false, version: '1.0.0' });
    expect(result.reason).toContain('changed the library');
  });

  it('takes the level from the commits that change the library only', () => {
    const result = nextVersion('1.0.0', [
      { message: 'feat(docs): add a page', files: ['preview/new-page.html'] },
      { message: 'fix(button): correct the focus ring', files: ['packages/web/src/components/actions/_button.scss'] },
    ]);
    expect(result).toMatchObject({ release: true, version: '1.0.1' });
  });

  it('still releases for a Release-As line, whatever the commit changes', () => {
    expect(nextVersion('1.0.0', [{ message: 'docs: x\n\nRelease-As: 2.0.0', files: ['README.md'] }])).toMatchObject({ release: true, version: '2.0.0' });
  });

  it('counts a commit whose files are not known, as before', () => {
    expect(nextVersion('1.0.0', ['feat: a'])).toMatchObject({ release: true, version: '1.1.0' });
  });
});

describe('reading the git history', { timeout: 30000 }, () => {
  const run = (cwd, ...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });

  function repository(steps) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nhsw-version-'));
    run(cwd, 'init', '-q', '-b', 'main');
    run(cwd, 'config', 'user.email', 'test@example.com');
    run(cwd, 'config', 'user.name', 'Test');
    fs.mkdirSync(path.join(cwd, 'packages/web'), { recursive: true });
    fs.writeFileSync(path.join(cwd, 'packages/web/package.json'), JSON.stringify({ version: '0.1.0' }));
    for (const step of steps) {
      if (step.tag) {
        run(cwd, 'tag', step.tag);
      } else if (step.merge) {
        run(cwd, 'checkout', '-q', '-b', 'topic');
        fs.mkdirSync(path.join(cwd, path.dirname(step.file)), { recursive: true });
        fs.appendFileSync(path.join(cwd, step.file), 'change\n');
        run(cwd, 'add', '-A');
        run(cwd, 'commit', '-q', '-m', 'work in progress');
        run(cwd, 'checkout', '-q', 'main');
        run(cwd, 'merge', '-q', '--no-ff', 'topic', '-m', step.merge);
        run(cwd, 'branch', '-q', '-D', 'topic');
      } else {
        const file = step.file || 'file.txt';
        fs.mkdirSync(path.join(cwd, path.dirname(file)), { recursive: true });
        fs.appendFileSync(path.join(cwd, file), `${step.message}\n`);
        run(cwd, 'add', '-A');
        run(cwd, 'commit', '-q', '-m', step.message);
      }
    }
    return cwd;
  }

  const cleanup = (cwd) => fs.rmSync(cwd, { recursive: true, force: true });

  it('looks at the commits since the highest version tag, ignoring other tags', () => {
    const cwd = repository([
      { message: 'feat: first', file: 'packages/web/src/a.scss' },
      { tag: 'v0.1.9' },
      { tag: 'v0.1.10' },
      { tag: 'backup-pre-squash-main' },
      { message: 'fix: second', file: 'packages/web/src/a.scss' },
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

  it('reads the version from the package when there are no tags, and counts every commit', () => {
    const cwd = repository([{ message: 'feat: first', file: 'packages/web/src/a.scss' }]);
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

  it('lists the files each commit changed', () => {
    const cwd = repository([{ message: 'chore: start' }, { tag: 'v1.0.0' }, { message: 'fix: a', file: 'packages/web/src/js/a.js' }, { message: 'docs: b', file: 'preview/b.html' }]);
    try {
      expect(commits('v1.0.0', cwd)).toEqual([
        { message: 'docs: b', files: ['preview/b.html'] },
        { message: 'fix: a', files: ['packages/web/src/js/a.js'] },
      ]);
    } finally {
      cleanup(cwd);
    }
  });

  it('does not release when a feat only changes the docs site', () => {
    const cwd = repository([{ message: 'chore: start' }, { tag: 'v1.0.0' }, { message: 'feat(docs): new page', file: 'preview/page.html' }]);
    try {
      expect(determine(cwd)).toMatchObject({ current: '1.0.0', release: false, version: '1.0.0' });
    } finally {
      cleanup(cwd);
    }
  });

  it('releases when a later fix changes the library', () => {
    const cwd = repository([
      { message: 'chore: start' },
      { tag: 'v1.0.0' },
      { message: 'feat(docs): new page', file: 'preview/page.html' },
      { message: 'fix(tabs): keyboard focus', file: 'packages/web/src/components/tabs/_tabs.scss' },
    ]);
    try {
      expect(determine(cwd)).toMatchObject({ release: true, version: '1.0.1' });
    } finally {
      cleanup(cwd);
    }
  });

  it('still releases for a library commit made before the move into packages/web', () => {
    const cwd = repository([
      { message: 'chore: start' },
      { tag: 'v1.0.0' },
      { message: 'feat(tokens): add a theme', file: 'src/tokens/dark.json' },
      { message: 'build: move the package', file: 'packages/web/src/tokens/dark.json' },
    ]);
    try {
      expect(determine(cwd)).toMatchObject({ release: true, version: '1.1.0' });
    } finally {
      cleanup(cwd);
    }
  });

  it('counts a merge commit titled feat by what it brought into main', () => {
    const cwd = repository([{ message: 'chore: start' }, { tag: 'v1.0.0' }, { merge: 'feat(footer): add a licence line', file: 'packages/web/src/components/site/_footer.scss' }]);
    try {
      expect(determine(cwd)).toMatchObject({ release: true, version: '1.1.0' });
    } finally {
      cleanup(cwd);
    }
  });
});
