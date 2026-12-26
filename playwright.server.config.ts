/**
 * Messaging tests against a real server that is made for the run and thrown away afterwards.
 *   LIFELINK_SYNAPSE=/path/to/python  a Python that has matrix-synapse installed (see server/README.md)
 * Separate from `npm run test:e2e`, which needs no server.
 */
import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4319);

export default defineConfig({
  testDir: 'tests/server',
  outputDir: 'test-results-server',
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  globalSetup: './tests/server/start-synapse.ts',
  use: {
    baseURL: `http://localhost:${port}/`,
    locale: 'en-GB',
    launchOptions: {
      executablePath: process.env.LIFELINK_CHROMIUM || undefined,
      args: [
        '--use-fake-device-for-media-stream=device-count=3',
        '--use-fake-ui-for-media-stream',
        '--autoplay-policy=no-user-gesture-required',
        // Test machines often have no multicast, which these hidden local names need.
        '--disable-features=WebRtcHideLocalIpsWithMdns',
      ],
    },
    trace: 'retain-on-failure',
    actionTimeout: 20_000,
  },
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort --bypass-lock`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
  },
});
