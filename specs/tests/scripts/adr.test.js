// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(import.meta.dirname, '../../../decisions');
const read = (file) => fs.readFileSync(path.join(DIR, file), 'utf8').replace(/\r\n/g, '\n');
const records = fs.readdirSync(DIR).filter((file) => file.endsWith('.md') && !['README.md', 'template.md'].includes(file));
const STATUSES = ['Proposed', 'Under Review', 'Accepted', 'Rejected', 'Superseded', 'Deprecated'];
const REQUIRED_HEADINGS = ['Summary', 'Drivers', 'Options', 'Options Analysis', 'Recommendation'];
const OPTIONAL_HEADINGS = ['More Information'];

const headings = (text) => [...text.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
const field = (text, name) => text.match(new RegExp(`^- ${name}: (.+)$`, 'm'))?.[1];
const statusOf = (text) => field(text, 'Status');
const levelOf = (text) => field(text, 'Level');
const dateOf = (text) => field(text, 'Updated');

describe('architecture decision records', () => {
  it('has at least one record', () => {
    expect(records.length).toBeGreaterThan(0);
  });

  it('gives the template every heading, including the optional ones', () => {
    expect(headings(read('template.md'))).toEqual([...REQUIRED_HEADINGS, ...OPTIONAL_HEADINGS]);
  });

  it('lists the six DHCW statuses in the index', () => {
    for (const status of STATUSES) expect(read('README.md')).toContain(`| ${status} |`);
  });

  describe.each(records)('%s', (file) => {
    const text = read(file);

    it('is named in kebab-case, with no number', () => {
      expect(file).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*\.md$/);
    });

    it('has a Title Case title', () => {
      const title = text.match(/^# (.+)$/m)[1];
      expect(title.split(' ').every((word) => /^[A-Z0-9]/.test(word))).toBe(true);
    });

    it('has the DHCW template headings, with the options analysed one for one', () => {
      const found = headings(text);
      expect(found.slice(0, REQUIRED_HEADINGS.length)).toEqual(REQUIRED_HEADINGS);
      expect(OPTIONAL_HEADINGS).toEqual(expect.arrayContaining(found.slice(REQUIRED_HEADINGS.length)));
      const names = (section) => text.split(`## ${section}\n`)[1].split('\n## ')[0].match(/^### .+$/gm);
      expect(names('Options Analysis')).toEqual(names('Options'));
      expect(text).toMatch(/^### Consequences$/m);
      expect(text).toMatch(/^### Confirmation$/m);
    });

    it('has a known status, a level from 1 to 4 and a date', () => {
      expect(STATUSES).toContain(statusOf(text));
      expect(['1', '2', '3', '4']).toContain(levelOf(text));
      expect(dateOf(text)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('is listed in the index with the same title, level, status and date', () => {
      const title = text.match(/^# (.+)$/m)[1];
      expect(read('README.md')).toContain(`| [${title}](${file}) | ${levelOf(text)} | ${statusOf(text)} | ${dateOf(text)} |`);
    });
  });
});

describe('architecture decision record skill for Claude Code', () => {
  const folder = path.resolve(import.meta.dirname, '../../../.claude/skills/architecture-decision-record-skill');
  const skill = fs.readFileSync(path.join(folder, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
  const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const rules = skill.split('## Rules for this repository\n')[1]?.split('\n## ')[0] ?? '';

  it('is named after its folder and has a description', () => {
    expect(frontmatter).toMatch(/^name: architecture-decision-record-skill$/m);
    expect(frontmatter).toMatch(/^description: .{40,}$/m);
  });

  it('keeps the upstream reference files it points to', () => {
    for (const file of ['reference/templates.md', 'reference/writing-guide.md']) {
      expect(skill).toContain(file);
      expect(fs.existsSync(path.join(folder, file)), file).toBe(true);
    }
  });

  it('puts the repository rules before the general guidance', () => {
    expect(rules).not.toBe('');
    expect(skill.indexOf('## Rules for this repository')).toBeLessThan(skill.indexOf('## 1. Decide if this decision deserves an ADR'));
  });

  it('uses the decisions folder, its template and the ADR test', () => {
    expect(rules).toContain('decisions/template.md');
    expect(rules).toContain('decisions/README.md');
    expect(rules).toContain('specs/tests/scripts/adr.test.js');
  });

  it('knows every status, and will not accept, edit or invent', () => {
    for (const status of ['Proposed', 'Under Review', 'Accepted', 'Rejected', 'Superseded', 'Deprecated']) expect(rules).toContain(status);
    expect(rules).toMatch(/Never use `Accepted`/);
    expect(rules).toMatch(/Never edit or delete an accepted record/);
    expect(rules).toMatch(/Do not invent facts, options or names/);
  });

  it('knows the levels, and that the repository is public', () => {
    expect(rules).toMatch(/Level 1/);
    expect(rules).toMatch(/Level 2 to 4/);
    expect(rules).toMatch(/This repository is public/);
  });

  it('is described in the decisions README, with where it comes from and its licence', () => {
    const readme = read('README.md');
    expect(readme).toContain('.claude/skills/architecture-decision-record-skill/SKILL.md');
    expect(readme).toContain('/architecture-decision-record-skill');
    expect(readme).toContain('Open Government Licence');
    expect(readme).toContain('github.com/architecture-decision-record/architecture-decision-record');
  });
});
