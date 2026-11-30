import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { dedupe: ['vue'] },
  optimizeDeps: {
    include: [
      'vue',
      '@ui-sdk/core',
      '@ui-sdk/core/calendar',
      '@ui-sdk/core/combobox',
      '@ui-sdk/core/menu',
      '@ui-sdk/core/popover',
      '@ui-sdk/core/select',
      '@ui-sdk/vue/accordion',
      '@ui-sdk/vue/button',
      '@ui-sdk/vue/calendar',
      '@ui-sdk/vue/checkbox',
      '@ui-sdk/vue/combobox',
      '@ui-sdk/vue/dialog',
      '@ui-sdk/vue/menu',
      '@ui-sdk/vue/popover',
      '@ui-sdk/vue/radio',
      '@ui-sdk/vue/select',
      '@ui-sdk/vue/separator',
      '@ui-sdk/vue/slider',
      '@ui-sdk/vue/switch',
      '@ui-sdk/vue/tabs',
      '@ui-sdk/vue/toggle',
      '@ui-sdk/vue/toolbar',
      '@ui-sdk/vue/tooltip',
    ],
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
    },
  },
})
