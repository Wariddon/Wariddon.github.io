import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4179';
export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  retries: 0,
  use: {
    baseURL, channel: 'chrome',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node server.cjs',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 15000,
  },
});
