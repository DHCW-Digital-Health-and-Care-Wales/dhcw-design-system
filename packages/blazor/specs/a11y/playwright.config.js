'use strict';

// Accessibility tests for the Blazor demo catalogue.
// Run from the repo root (needs the .NET SDK and `npm ci`):
//   npx playwright test -c packages/blazor/specs/a11y/playwright.config.js
// Playwright starts the demo app itself, or reuses one already running on the port.

const path = require('path');
const { defineConfig, devices } = require('@playwright/test');

const PORT = 5116;
const DEMO_PROJECT = path.join(__dirname, '..', '..', 'src', 'DHCW.DesignSystem.Demo');

module.exports = defineConfig({
  testDir: __dirname,
  // One demo server, and Blazor Server keeps a live connection per page, so run one test at a time.
  workers: 1,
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
