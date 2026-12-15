import { afterAll, describe, expect, it } from 'vitest'
import { eq, inArray } from 'drizzle-orm'
import { app } from '../../../app'
import { getDb } from '../../../db'
import { closeTestDb, createSystemSession, TEST_PASSWORD, testId } from '../../../testing/session'
import { sessions } from '../../auth/auth.table'
import { getAuth } from '../../auth/auth'
import { roles, roleAssignments } from '../roles/roles.table'
import { users } from './users.table'

const createRequest = (body: unknown, cookie = '') => app.request('/users/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
  body: JSON.stringify(body),
})

describe('user credential creation route', () => {
  const createdUserIds: string[] = []
  const createdRoleIds: string[] = []

  afterAll(async () => {
    const db = getDb()
    if (createdUserIds.length) await db.delete(users).where(inArray(users.id, createdUserIds))
    if (createdRoleIds.length) await db.delete(roles).where(inArray(roles.id, createdRoleIds))
    await closeTestDb()
  })

  it('creates a user with a valid credential payload', async () => {
    const session = await createSystemSession(['create-users'], 'user-create')
    const secondRoleId = testId('second-role')
    createdRoleIds.push(secondRoleId)
    await getDb().insert(roles).values({ id: secondRoleId, roleCode: testId('second-role-code'), name: 'Second Role' })
    const response = await createRequest({
      name: 'Created User',
      email: `${testId('created')}@example.invalid`,
      password: 'password-123',
      roleIds: [session.roleId, secondRoleId],
    }, session.cookie)

    expect(response.status).toBe(201)
    const user = (await response.json()).data
    createdUserIds.push(user.id)
    expect(user).toMatchObject({ name: 'Created User' })
    expect(await getDb().select({ roleId: roleAssignments.roleId }).from(roleAssignments).where(eq(roleAssignments.userId, user.id))).toHaveLength(2)
  })

  it('rejects duplicate emails', async () => {
    const session = await createSystemSession(['create-users'], 'user-dup')
    const payload = { name: 'First User', email: `${testId('duplicate')}@example.invalid`, password: 'password-123', roleIds: [session.roleId] }
    const first = await createRequest(payload, session.cookie)
    expect(first.status).toBe(201)
    createdUserIds.push((await first.json()).data.id)
    expect((await createRequest({ ...payload, name: 'Second User' }, session.cookie)).status).toBe(409)
  })

  it('requires create-users permission', async () => {
    const limited = await createSystemSession([], 'user-limited')
    expect((await createRequest({})).status).toBe(401)
    expect((await createRequest({}, limited.cookie)).status).toBe(403)
  })

  it('rejects duplicate, missing, and inactive initial roles before account creation', async () => {
    const session = await createSystemSession(['create-users'], 'user-invalid-roles')
    const inactiveRoleId = testId('inactive-role')
    createdRoleIds.push(inactiveRoleId)
    await getDb().insert(roles).values({ id: inactiveRoleId, roleCode: testId('inactive-role-code'), name: 'Inactive Role', active: false })
    for (const { roleIds, status } of [
      { roleIds: [session.roleId, session.roleId], status: 400 },
      { roleIds: [testId('missing-role')], status: 422 },
      { roleIds: [inactiveRoleId], status: 422 },
    ]) {
      const email = `${testId('rejected')}@example.invalid`
      const response = await createRequest({ name: 'Rejected User', email, password: 'password-123', roleIds }, session.cookie)
      expect(response.status).toBe(status)
      expect(await getDb().select({ id: users.id }).from(users).where(eq(users.email, email))).toHaveLength(0)
    }
  })

  it('deletes sessions when an active user is disabled', async () => {
    const session = await createSystemSession(['create-users', 'update-users'], 'user-disable')
    const second = await getAuth().api.signInEmail({ body: { email: session.email, password: TEST_PASSWORD }, returnHeaders: true })
    const secondCookie = second.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect((await app.request('/me', { headers: { Cookie: session.cookie } })).status).toBe(200)
    const fileRequest = () => app.request('/files/object', { headers: { Cookie: secondCookie } })
    expect((await fileRequest()).status).toBe(400)
    expect(await getDb().select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, session.userId))).toHaveLength(2)

    const response = await app.request(`/users/update/${session.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: session.cookie },
      body: JSON.stringify({ statusCode: 'non_active' }),
    })
    expect(response.status).toBe(200)
    expect(await getDb().select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, session.userId))).toHaveLength(0)
    expect((await app.request('/me', { headers: { Cookie: session.cookie } })).status).toBe(401)
    expect((await fileRequest()).status).toBe(401)
  })

  it('paginates users that match the name or email search and status filter', async () => {
    const { cookie } = await createSystemSession(['list-users'], 'user-list')
    const term = testId('search')
    const rows = [
      { id: testId('email-match'), name: 'B User', email: `${term}@example.invalid`, statusCode: 'active' },
      { id: testId('name-match'), name: `A ${term}`, email: `${testId('email')}@example.invalid`, statusCode: 'active' },
      { id: testId('inactive'), name: `A ${term}`, email: `${testId('email')}@example.invalid`, statusCode: 'non_active' },
      { id: term, name: 'Unmatched User', email: `${testId('email')}@example.invalid`, statusCode: 'active' },
    ] as const
    createdUserIds.push(...rows.map((row) => row.id))
    await getDb().insert(users).values([...rows])
    const list = (page: number, order = 'asc') =>
      app.request(`/users/list?search=${term}&statusCode=active&pageSize=1&page=${page}&order=${order}`, { headers: { Cookie: cookie } })
    const [first, second, descending] = await Promise.all([list(1), list(2), list(1, 'desc')])
    expect([first.status, second.status, descending.status]).toEqual([200, 200, 200])
    expect(await first.json()).toMatchObject({ data: [{ id: rows[1].id }], meta: { page: 1, pageSize: 1, total: 2 } })
    expect(await second.json()).toMatchObject({ data: [{ id: rows[0].id }], meta: { page: 2, pageSize: 1, total: 2 } })
    expect(await descending.json()).toMatchObject({ data: [{ id: rows[0].id }], meta: { page: 1, pageSize: 1, total: 2 } })
  })
})
