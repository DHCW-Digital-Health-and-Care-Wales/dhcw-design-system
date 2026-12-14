import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('website breadcrumbs use the flush modifier', () => {
  it.each(['preview/_includes/breadcrumb.html', 'preview/_includes/prototype-kit-breadcrumb.html'])('%s', (file) => {
    const html = readFileSync(file, 'utf8');
    const navs = html.match(/<nav class="nhsw-breadcrumb[^"]*"/g) || [];
    expect(navs.length).toBeGreaterThan(0);
    for (const nav of navs) expect(nav).toContain('nhsw-breadcrumb--flush');
  });
});
