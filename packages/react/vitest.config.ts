import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['specs/tests/**/*.test.{ts,tsx}'],
    setupFiles: ['specs/tests/setup.ts'],
  },
});
