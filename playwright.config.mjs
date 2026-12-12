import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.mjs',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4178', channel: process.env.ASK_BROWSER_CHANNEL || undefined },
  webServer: {
    command: 'npm run preview -- --port 4178 --strictPort',
    url: 'http://127.0.0.1:4178',
    timeout: 30_000,
  },
})
