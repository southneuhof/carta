import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'dotenv'
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test'
import { isE2eIteration, prepareForTest, requiredE2eValue } from './state'

const apiRoot = resolve(__dirname, '../../api')

function localCredentials() {
  const env = parse(readFileSync(resolve(apiRoot, '.env')))
  if (!env.CARTA_ADMIN_EMAIL || !env.CARTA_ADMIN_PASSWORD) throw new Error('The local administrator credentials are missing in apps/api/.env.')
  return { email: env.CARTA_ADMIN_EMAIL, password: env.CARTA_ADMIN_PASSWORD }
}

async function login(page: Page) {
  const { email, password } = localCredentials()
  await page.goto('/auth/login')
  await page.getByRole('textbox').first().fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: 'Login', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/login'))
}

let fastAuthState: Awaited<ReturnType<APIRequestContext['storageState']>> | undefined

export const test = base.extend<{ authenticatedPage: Page; e2eState: void; fastAuth: boolean }>({
  fastAuth: [false, { option: true }],
  e2eState: [
    async ({ browserName: _browserName }, use) => {
      prepareForTest()
      await use()
    },
    { auto: true },
  ],
  storageState: async ({ e2eState: _e2eState, fastAuth, playwright }, use) => {
    if (!fastAuth || !isE2eIteration()) {
      await use({ cookies: [], origins: [] })
      return
    }
    if (!fastAuthState) {
      const request = await playwright.request.newContext({ baseURL: requiredE2eValue('E2E_API_URL') })
      try {
        const signIn = await request.post('/api/auth/sign-in/email', { data: localCredentials(), headers: { Origin: requiredE2eValue('E2E_WEB_URL') } })
        if (!signIn.ok()) throw new Error(`Fast E2E sign-in failed with status ${signIn.status()}.`)
        const me = await request.get('/me')
        if (!me.ok()) throw new Error(`Fast E2E identity check failed with status ${me.status()}.`)
        const identity = (await me.json()).data
        if (identity.user.email !== 'admin@example.com' || !identity.roleCodes.includes('administrator')) {
          throw new Error('Fast E2E identity did not match the seeded administrator.')
        }
        fastAuthState = await request.storageState()
      } finally {
        await request.dispose()
      }
    }
    await use(fastAuthState)
  },
  authenticatedPage: async ({ page, fastAuth }, use) => {
    const apiUrl = requiredE2eValue('E2E_API_URL')
    await expect.poll(async () => (await page.request.get(`${apiUrl}/health`)).ok(), { timeout: 30_000 }).toBe(true)
    if (!fastAuth || !isE2eIteration()) await login(page)
    await use(page)
  },
})

export { expect }
