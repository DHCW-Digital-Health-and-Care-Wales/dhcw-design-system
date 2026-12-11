import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const text = fs.readFileSync(path.join(ROOT, 'CONTRIBUTING.md'), 'utf8').replace(/\r\n/g, '\n');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const headings = [...text.matchAll(/^## (.+)$/gm)].map((match) => match[1]);

describe('CONTRIBUTING.md', () => {
  it('covers set up, commands, making a change, commit messages, branching and review, and releases', () => {
    for (const heading of ['Set up', 'Everyday commands', 'Making a change', 'Commit messages', 'Branching and review', 'Releases']) {
      expect(headings).toContain(heading);
    }
  });

  it('only links to files and folders that exist', () => {
    const links = [...text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((match) => match[1]).filter((link) => !/^[a-z]+:/i.test(link));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(fs.existsSync(path.join(ROOT, link)), link).toBe(true);
  });

  describe('images', () => {
    const images = [...text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map((match) => ({ alt: match[1], link: match[2] }));

    it('uses forward slashes in every link, because GitHub does not read backslashes as folders', () => {
      for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) expect(match[1], match[1]).not.toContain('\\');
    });

    it('has alt text for every image, and a different one for each', () => {
      for (const image of images) expect(image.alt.trim(), image.link).not.toBe('');
      expect(new Set(images.map((image) => image.alt)).size).toBe(images.length);
    });

    it('only uses image files that are what their extension says', () => {
      for (const { link } of images) {
        const file = fs.readFileSync(path.join(ROOT, link));
        const start = file.subarray(0, 300).toString('latin1');
        if (link.endsWith('.png')) expect(file.subarray(0, 4).toString('hex'), link).toBe('89504e47');
        else if (link.endsWith('.svg')) expect(start, link).toMatch(/<svg\b/);
        else if (/\.jpe?g$/.test(link)) expect(file.subarray(0, 2).toString('hex'), link).toBe('ffd8');
        else expect(link, 'an image type this test knows').toMatch(/\.(png|svg|jpe?g)$/);
      }
    });
  });

  it('only names npm scripts that exist', () => {
    const named = [...text.matchAll(/`npm (?:run )?([a-z:]+)`/g)].map((match) => match[1]);
    expect(named.length).toBeGreaterThan(0);
    for (const script of named) {
      if (script === 'ci') continue;
      expect(Object.keys(pkg.scripts), script).toContain(script === 'test' ? 'test' : script);
    }
  });

  it('lists the commit types that cause a release', () => {
    for (const type of ['feat', 'fix', 'BREAKING CHANGE']) expect(text).toContain(type);
  });

  it('tells people the colour tokens come from the JSON file', () => {
    expect(text).toContain('packages/web/src/tokens/colours.tokens.json');
  });
});
