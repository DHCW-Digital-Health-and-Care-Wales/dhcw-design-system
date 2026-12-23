import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
// The design system's own scripts, so the tests run the components with the real ones.
import '../../../web/src/js/nhsw-behaviours.js';
import '../../../web/src/js/nhsw-date-picker.js';

// Every component is also mounted, removed and mounted again, as React does in development.
configure({ reactStrictMode: true });

// jsdom doesn't scroll.
Element.prototype.scrollIntoView = () => {};

// React reports mistakes, such as a missing key, in the console. Any of those fails the test.
beforeEach(() => {
  vi.spyOn(console, 'error');
});

afterEach(() => {
  cleanup();
  const mistakes = vi.mocked(console.error).mock.calls.map((call) => call.join(' '));
  vi.restoreAllMocks();
  expect(mistakes).toEqual([]);
});
