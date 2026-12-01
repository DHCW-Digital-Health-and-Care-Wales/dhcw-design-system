'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const HEADER = /^(\w+)(?:\([^)]*\))?(!)?:\s*\S/;
const LEVELS = ['patch', 'minor', 'breaking'];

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

function nextVersion(current, allMessages) {
  const messages = allMessages.filter((message) => !/^chore\(release\):/.test(message));
  const forced = forcedVersion(messages);
  if (forced && compare(forced, current) > 0) return { release: true, version: forced, reason: 'a Release-As line' };

  const levels = messages.map(levelOf).filter(Boolean);
  const top = LEVELS.filter((level) => levels.includes(level)).pop();
  if (!top) return { release: false, version: current, reason: 'no feat, fix or breaking commits since the last release' };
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

function determine(cwd = ROOT) {
  const tag = latestTag(cwd);
  const current = tag ? tag.slice(1) : JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8')).version;
  return { current, ...nextVersion(current, commitMessages(tag, cwd)) };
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

module.exports = { levelOf, bump, nextVersion, latestTag, commitMessages, determine };
