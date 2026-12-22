'use strict';

// Browser tests for the Blazor demo catalogue: accessibility, and components that use the design system's scripts.
// Run from the repo root (needs the .NET SDK and `npm ci`):
//   npx playwright test -c packages/blazor/specs/a11y/playwright.config.js
// Playwright starts the demo app itself, or reuses one already running on the port.

const path = require('path');
const { defineConfig, devices } = require('@playwright/test');

const PORT = 5116;
const DEMO_PROJECT = path.join(__dirname, '..', '..', 'src', 'DHCW.DesignSystem.Demo');

module.exports = defineConfig({
  testDir: __dirname,
  // Every test has its own page, and one demo server is enough for a few at a time.
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `dotnet run --project "${DEMO_PROJECT}" --launch-profile http`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
    env: { DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
