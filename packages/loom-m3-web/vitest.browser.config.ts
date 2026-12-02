import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [tailwindcss()],
  optimizeDeps: {
    include: [
      '@ui-sdk/core/date', '@ui-sdk/web/calendar', '@ui-sdk/web/checkbox', '@ui-sdk/web/dialog',
      '@ui-sdk/web/menu', '@ui-sdk/web/popover', '@ui-sdk/web/radio', '@ui-sdk/web/select',
      '@ui-sdk/web/slider', '@ui-sdk/web/switch', '@ui-sdk/web/accordion', '@ui-sdk/web/combobox',
      '@ui-sdk/web/tooltip', '@ui-sdk/web/tabs', '@ui-sdk/web/toolbar',
    ],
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
