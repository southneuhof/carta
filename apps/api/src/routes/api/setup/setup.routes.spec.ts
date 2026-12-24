import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { runMigrations } from '../../../../scripts/migrate.mjs'
import { app } from '../../../app'
import { closeDb, getDb } from '../../../db'
import { permissionCatalog } from '../../../identity'
import { permissions } from '../../(authenticated)/permissions/schema'
import { roles } from '../../(authenticated)/roles/schema'
import { users } from '../../(authenticated)/users/schema'
import { accounts, sessions } from '../../auth/schema'

let template: string | undefined
let directory: string | undefined
const email = 'first-admin@example.com'
const password = 'a'.repeat(160)

async function cleanupDatabase() {
  vi.unstubAllEnvs()
  try {
    await closeDb()
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true })
    directory = undefined
  }
}

beforeAll(async () => {
  try {
    template = await mkdtemp(join(tmpdir(), 'carta-setup-template-'))
    await runMigrations({ connectionString: `pglite://${template}` })
  } catch (error) {
    await cleanupDatabase()
    throw error
  }
}, 30_000)

beforeEach(async () => {
  try {
    await closeDb()
    directory = await mkdtemp(join(tmpdir(), 'carta-setup-'))
    await cp(template!, directory, { recursive: true })
    vi.stubEnv('DATABASE_URL', `pglite://${directory}`)
  } catch (error) {
    await cleanupDatabase()
    throw error
  }
})

afterEach(cleanupDatabase)

afterAll(async () => {
  if (template) await rm(template, { recursive: true, force: true })
})

function post(path: string, body: object) {
  return app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const setup = (address = email) => post('/api/setup', { name: '  First Admin  ', email: address, password })

it('sets up the first administrator and blocks a second setup', async () => {
  const status = await app.request('/api/setup/status')
  expect(status.status).toBe(200)
  expect(await status.json()).toEqual({ needsSetup: true })

  const created = await setup()
  expect(created.status).toBe(200)
  const { user } = await created.json()
  expect(user).toEqual({ id: expect.any(String), name: 'First Admin', email })

  const signIn = await post('/api/auth/sign-in/email', { email, password })
  expect(signIn.status).toBe(200)
  const cookie = signIn.headers.get('set-cookie')?.split(';')[0] ?? ''
  const me = await app.request('/me', { headers: { Cookie: cookie } })
  expect(me.status).toBe(200)
  const identity = await me.json()
  expect(identity).toMatchObject({
    data: {
      userId: user.id,
      user: { ...user, statusCode: 'active' },
      roleCodes: ['administrator'],
    },
  })
  expect(identity.data.permissions.sort()).toEqual(permissionCatalog.map(([code]) => code).sort())

  expect(await (await app.request('/api/setup/status')).json()).toEqual({ needsSetup: false })
  const repeated = await setup('another-admin@example.com')
  expect(repeated.status).toBe(409)
  expect(await repeated.json()).toMatchObject({ error: 'conflict' })
  expect(await getDb().select({ id: users.id }).from(users)).toEqual([{ id: user.id }])
})

it('blocks setup when the only user is inactive and has no role', async () => {
  await getDb().insert(users).values({ name: 'Existing User', email: 'existing@example.com', statusCode: 'non_active' })
  expect(await (await app.request('/api/setup/status')).json()).toEqual({ needsSetup: false })
  expect((await setup()).status).toBe(409)
  expect(await getDb().select({ email: users.email }).from(users)).toEqual([{ email: 'existing@example.com' }])
})

it('rolls back account and permission writes if the role assignment fails', async () => {
  const db = getDb()
  await db.execute(sql`ALTER TABLE role_assignments ADD CONSTRAINT reject_assignment CHECK (false)`)
  expect((await setup()).status).toBe(500)
  expect(await db.select({ id: users.id }).from(users)).toEqual([])
  expect(await db.select({ id: accounts.id }).from(accounts)).toEqual([])
  expect(await db.select({ id: sessions.id }).from(sessions)).toEqual([])
  expect(await db.select({ id: roles.id }).from(roles)).toEqual([])
  expect(await db.select({ id: permissions.id }).from(permissions)).toEqual([])

  await db.execute(sql`ALTER TABLE role_assignments DROP CONSTRAINT reject_assignment`)
  expect((await setup()).status).toBe(200)
})
