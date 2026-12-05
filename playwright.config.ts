import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const APP_URL = 'http://127.0.0.1:4173/';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: isCI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'results/junit.xml' }], ['json', { outputFile: 'results/report.json' }]]
    : [['list'], ['html', { open: 'on-failure' }]],
  use: {
    actionTimeout: 5_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  // The app under test lives in app/ and is served locally for every run.
  webServer: {
    command: 'node scripts/serve.mjs',
    url: APP_URL,
    reuseExistingServer: !isCI,
    timeout: 20_000,
  },
  projects: [
    {
      name: 'e2e-desktop',
      testDir: './tests/e2e',
      use: { ...devices['Desktop Chrome'], baseURL: APP_URL },
    },
    {
      name: 'e2e-mobile',
      testDir: './tests/e2e',
      use: { ...devices['Pixel 5'], baseURL: APP_URL },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: 'https://jsonplaceholder.typicode.com' },
    },
  ],
});
