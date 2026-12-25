import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4319);
// Optional: use an already installed Chromium instead of Playwright's own download.
const executablePath = process.env.LIFELINK_CHROMIUM || undefined;

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  workers: process.env.CI ? 1 : 2,
  timeout: 45_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}/`,
    locale: 'en-GB',
    launchOptions: { executablePath },
    trace: 'retain-on-failure',
  },
  // Runs against the production build: `npm run build` first.
  webServer: {
    // --bypass-lock: Vite otherwise refuses while the developer's own preview is open.
    command: `npm run preview -- --port ${port} --strictPort --bypass-lock`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
  },
});
