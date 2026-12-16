import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  reporter: 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 2,
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node --import tsx e2e/server.ts',
      url: 'http://localhost:3000/api/auth/me',
      // The first run on a machine downloads MongoDB.
      timeout: 600_000,
    },
    {
      command: 'npm run dev --workspace client',
      url: 'http://localhost:4200',
      timeout: 180_000,
    },
  ],
});
