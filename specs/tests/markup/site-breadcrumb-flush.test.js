import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('website breadcrumbs use the flush modifier', () => {
  it('preview/_includes/breadcrumb.html', () => {
    const html = readFileSync('preview/_includes/breadcrumb.html', 'utf8');
    const navs = html.match(/<nav class="nhsw-breadcrumb[^"]*"/g) || [];
    expect(navs.length).toBeGreaterThan(0);
    for (const nav of navs) expect(nav).toContain('nhsw-breadcrumb--flush');
  });
});
