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
              swipeUp: async ({ page, frame }, selector: string) => {
                const bounds = await (await frame()).locator(selector).boundingBox()
                if (!bounds) throw new Error(`No bounds for ${selector}`)
                const session = await page.context().newCDPSession(page)
                const x = Math.round(bounds.x + bounds.width / 2)
                const y = Math.round(bounds.y + bounds.height / 2)
                try {
                  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
                  for (const distance of [35, 70, 105]) {
                    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - distance }] })
                  }
                  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
                } finally {
                  await session.detach()
                }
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
        optimizeDeps: { include: ['@ui-sdk/web/dialog', '@ui-sdk/web/select'] },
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
