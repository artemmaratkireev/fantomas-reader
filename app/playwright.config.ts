import { defineConfig } from '@playwright/test'

const previewURL = process.env.READER_PREVIEW_URL

export default defineConfig({
  testDir: './tests',
  use: { browserName: 'chromium', baseURL: previewURL || 'http://127.0.0.1:4173', viewport: { width: 390, height: 844 } },
  webServer: previewURL ? undefined : { command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: false, timeout: 120000 },
})
