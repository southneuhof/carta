import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  optimizeDeps: {
    include: ['vue', 'reka-ui', 'tailwind-merge', '@internationalized/date'],
  },
  resolve: {
    alias: {
      '@southneuhof/loom-m3': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.browser.spec.ts'],
    isolate: false,
    fileParallelism: false,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      commands: {
        menuPointer: async ({ page }, action: 'down' | 'up') => {
          await page.mouse[action]()
        },
      },
    },
  },
})
