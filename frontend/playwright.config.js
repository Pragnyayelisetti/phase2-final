import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reportsRoot = path.resolve(__dirname, '..', 'reports', 'nfr', 'e2e');

export default defineConfig({
  testDir: './e2e',
  outputDir: path.join(reportsRoot, 'artifacts'),
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(reportsRoot, 'html-report'), open: 'never' }],
    ['json', { outputFile: path.join(reportsRoot, 'results.json') }],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5175',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    // Use installed Chrome only if explicitly requested via PW_CHANNEL; otherwise Playwright Chromium
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
