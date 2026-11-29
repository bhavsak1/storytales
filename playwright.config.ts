import { defineConfig, devices } from '@playwright/test'
import { loadEnvConfig } from '@next/env'

// Same .env.local the app uses (written by `npm run env:local`).
loadEnvConfig(process.cwd())

// End-to-end tests run against the local Supabase stack with AI_MODE=mock,
// so they never touch production or spend AI credits.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  // One worker: tests share the seeded parents and daily rate-limit counters.
  workers: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    // Optional: point at a preinstalled Chromium (e.g. a cloud dev box).
    ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: /(smoke|home|journey|heritage-voice)\.spec\.ts$/ },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // In CI, show the server's own log (requests, status codes, errors) next to failures.
    stdout: process.env.CI ? 'pipe' : 'ignore',
  },
})
