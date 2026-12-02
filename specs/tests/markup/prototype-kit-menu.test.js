import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const nav = loadYaml(fs.readFileSync(path.join(ROOT, 'preview/_data/prototype_kit_nav.yml'), 'utf8'));

function pageTitle(url) {
  const file = path.join(ROOT, 'preview', url.replace(/^\//, ''));
  expect(fs.existsSync(file), url).toBe(true);
  const title = fs.readFileSync(file, 'utf8').match(/^title:\s*(.+)$/m)[1].trim().replace(/^["']|["']$/g, '');
  const step = title.match(/^Step (\d+):\s*(.+)$/);
  return { number: step ? Number(step[1]) : null, name: step ? step[2] : title };
}

describe.each(['set_up', 'create', 'existing'])('the "%s" prototype kit menu matches its pages', (set) => {
  const items = nav[set].items;

  it('has an item for each step, numbered in order', () => {
    items.forEach((item, index) => {
      expect(item.title.startsWith(`${index + 1}. `), item.title).toBe(true);
    });
  });

  it.each(items.map((item, index) => [item.title, item, index]))('%s uses the page name', (title, item, index) => {
    const page = pageTitle(item.url);
    expect(item.title.replace(/^\d+\.\s*/, '')).toBe(page.name);
    if (page.number !== null) expect(page.number).toBe(index + 1);
  });
});
