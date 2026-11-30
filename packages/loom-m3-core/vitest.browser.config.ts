import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    fileParallelism: false,
    projects: [
      {
        test: {
          name: 'plain-css',
          include: ['src/**/plain.browser.spec.ts'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            commands: {
              actionPointer: async ({ page }, action: 'down' | 'up') => {
                await page.mouse[action]()
              },
              setReducedMotion: async ({ page }, reduced: boolean) => {
                await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
              },
            },
          },
        },
      },
      {
        plugins: [tailwindcss()],
        test: {
          name: 'tailwind',
          include: ['src/**/tailwind.browser.spec.ts'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
