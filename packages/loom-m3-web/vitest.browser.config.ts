import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [tailwindcss()],
  optimizeDeps: {
    include: ['@ui-sdk/core/date', '@ui-sdk/web/calendar', '@ui-sdk/web/dialog', '@ui-sdk/web/menu', '@ui-sdk/web/popover', '@ui-sdk/web/select'],
  },
  test: {
    include: ['src/**/*.browser.spec.ts'],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
})
