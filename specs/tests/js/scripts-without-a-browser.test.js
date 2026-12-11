// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

describe.each([
  'packages/web/src/js/nhsw-behaviours.js',
  'packages/web/dist/nhsw-behaviours.min.js',
  'packages/web/src/js/nhsw-date-picker.js',
  'packages/web/dist/nhsw-date-picker.min.js',
])('%s imported during server-side rendering', (file) => {
  it('can be required without a document, and exports initAll and destroy', () => {
    expect(typeof document).toBe('undefined');
    const api = require(`../../../${file}`);
    expect(typeof api.initAll).toBe('function');
    expect(typeof api.destroy).toBe('function');
  });
});
