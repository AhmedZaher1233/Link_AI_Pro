// Fixture: the shape of the suite's ONE shared config (never executed).
import { defineConfig, devices } from '@playwright/test';

const headless = process.env.PW_HEADLESS === '1';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: Number(process.env.PW_WORKERS ?? 2),
  outputDir: process.env.PW_OUTPUT_DIR ?? 'test-results',
  reporter: [['line'], ['json', { outputFile: process.env.PW_STAGE_JSON ?? 'artifacts/stages/unnamed.json' }], ['./helpers/progress-reporter.ts']],
  use: { baseURL: process.env.BASE_URL, channel: 'chrome', headless, locale: process.env.PW_LOCALE ?? 'en-US' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'backend', testMatch: /.*\.(api|db)\.spec\.ts/, use: { baseURL: process.env.API_BASE_URL ?? process.env.BASE_URL } },
  ],
});
