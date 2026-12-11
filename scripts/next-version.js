'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const HEADER = /^(\w+)(?:\([^)]*\))?(!)?:\s*\S/;
const LEVELS = ['patch', 'minor', 'breaking'];

// The published package: its source, and the scripts that build what it ships. A
// feat, fix or breaking commit only releases when it changes one of these, so
// a docs site or test change labelled feat or fix doesn't publish a new version.
// A Release-As line still forces a release whatever a commit changes.
// src/ is where the package was before it moved into packages/web, so commits
// made before the move still count. Nothing new can be added there.
const LIBRARY_PATHS = ['packages/web/', 'src/'];

function touchesLibrary(files) {
  return files.some((file) => LIBRARY_PATHS.some((library) => (library.endsWith('/') ? file.startsWith(library) : file === library)));
}

function parse(version) {
  const match = SEMVER.exec(version);
  if (!match) throw new Error(`"${version}" is not a plain x.y.z version.`);
  return match.slice(1).map(Number);
}

function compare(a, b) {
  const left = parse(a);
  const right = parse(b);
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

function levelOf(message) {
  const match = HEADER.exec(message.split('\n')[0]);
  if (!match) return null;
  if (match[2] || /^BREAKING[ -]CHANGE:/m.test(message)) return 'breaking';
  if (match[1] === 'feat') return 'minor';
  if (match[1] === 'fix') return 'patch';
  return null;
}

function bump(current, level) {
  const [major, minor, patch] = parse(current);
  if (level === 'breaking') return (major === 0 ? [0, minor + 1, 0] : [major + 1, 0, 0]).join('.');
  if (level === 'minor') return [major, minor + 1, 0].join('.');
  return [major, minor, patch + 1].join('.');
}

function forcedVersion(messages) {
  for (const message of messages) {
    const found = [...message.matchAll(/^Release-As:\s*(\d+\.\d+\.\d+)\s*$/gim)].map((match) => match[1]);
    if (found.length) return found[found.length - 1];
  }
  return null;
}

// Each commit is { message, files }, or just a message string when the files
// aren't known, which counts as changing the library.
function nextVersion(current, allCommits) {
  const commits = allCommits
    .map((commit) => (typeof commit === 'string' ? { message: commit, files: null } : commit))
    .filter((commit) => !/^chore\(release\):/.test(commit.message));
  const forced = forcedVersion(commits.map((commit) => commit.message));
  if (forced && compare(forced, current) > 0) return { release: true, version: forced, reason: 'a Release-As line' };

  const labelled = commits.filter((commit) => levelOf(commit.message));
  if (!labelled.length) return { release: false, version: current, reason: 'no feat, fix or breaking commits since the last release' };

  const levels = labelled.filter((commit) => commit.files === null || touchesLibrary(commit.files)).map((commit) => levelOf(commit.message));
  const top = LEVELS.filter((level) => levels.includes(level)).pop();
  if (!top) return { release: false, version: current, reason: 'no feat, fix or breaking commit since the last release changed the library' };
  return { release: true, version: bump(current, top), reason: `a ${top} change` };
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function latestTag(cwd = ROOT) {
  const tags = git(['tag', '--list', 'v[0-9]*.[0-9]*.[0-9]*', '--sort=-v:refname'], cwd)
    .split('\n')
    .filter((tag) => SEMVER.test(tag.slice(1)));
  return tags[0] || null;
}

function commitMessages(since, cwd = ROOT) {
  const range = since ? `${since}..HEAD` : 'HEAD';
  return git(['log', range, '--format=%B%x1e'], cwd)
    .split('\x1e')
    .map((message) => message.trim())
    .filter(Boolean);
}

// Commits since the tag, newest first, each with the files it changed. A merge
// commit lists what it changed against its first parent, so a merge titled
// feat or fix counts like any other commit.
function commits(since, cwd = ROOT) {
  const range = since ? `${since}..HEAD` : 'HEAD';
  return git(['log', range, '--format=%x1d%B%x1e', '--name-only', '--diff-merges=first-parent'], cwd)
    .split('\x1d')
    .filter((entry) => entry.includes('\x1e'))
    .map((entry) => {
      const [message, files] = entry.split('\x1e');
      return { message: message.trim(), files: files.split('\n').map((file) => file.trim()).filter(Boolean) };
    });
}

function determine(cwd = ROOT) {
  const tag = latestTag(cwd);
  const current = tag ? tag.slice(1) : JSON.parse(fs.readFileSync(path.join(cwd, 'packages/web/package.json'), 'utf8')).version;
  return { current, ...nextVersion(current, commits(tag, cwd)) };
}

function main() {
  const result = determine();
  console.log(
    result.release
      ? `Releasing ${result.version} (from ${result.current}) because of ${result.reason}.`
      : `No release: ${result.reason}. The version stays ${result.current}.`,
  );
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `release=${result.release}\nversion=${result.version}\n`);
  }
}

if (require.main === module) main();

module.exports = { LIBRARY_PATHS, touchesLibrary, levelOf, bump, nextVersion, latestTag, commitMessages, commits, determine };
