import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/browser',
  // The hosted runner software-renders WebGL; concurrent pages compete for CPU.
  workers: process.env.CI ? 1 : undefined,
  retries: process.env.CI ? 1 : 0,
  timeout: process.env.CI ? 120000 : 60000,
  expect: { timeout: 15000 },
  use: {
    baseURL: 'http://127.0.0.1:4180',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4180 --strictPort',
    url: 'http://127.0.0.1:4180',
    reuseExistingServer: !process.env.CI,
  },
})

