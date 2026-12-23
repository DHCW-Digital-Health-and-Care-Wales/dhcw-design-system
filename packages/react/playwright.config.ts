import { defineConfig, devices } from '@playwright/test';

// Browser tests for the demo: accessibility, and components that use the design system's scripts.
// Playwright starts the demo itself, or uses one that's already running.
const PORT = 5117;

export default defineConfig({
  testDir: 'specs/e2e',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run demo',
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
