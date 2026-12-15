import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { eq, inArray } from 'drizzle-orm'
import { app } from '../../../app'
import { closeDb, getDb } from '../../../db'
import { cleanupSessions, createSystemSession, testId as id } from '../../../testing/session'
import { sessions } from '../../auth/auth.table'
import { getAuth } from '../../auth/auth'
import { roles, roleAssignments } from '../roles/roles.table'
import { users } from './users.table'

function request(body: unknown, cookie = '') {
  return app.request('/users/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  })
}

describe('user credential creation route', () => {
  const createdEmails: string[] = []
  const extraRoles: string[] = []

  afterEach(async () => {
    if (createdEmails.length) await getDb().delete(users).where(inArray(users.email, createdEmails.splice(0)))
    if (extraRoles.length) await getDb().delete(roles).where(inArray(roles.id, extraRoles.splice(0)))
    await cleanupSessions()
  })
  afterAll(closeDb)

  it('creates a user with a valid credential payload', async () => {
    const sessionState = await createSystemSession(['create-users'])
    const secondRoleId = id('second-role')
    extraRoles.push(secondRoleId)
    const email = `${id('created')}@example.invalid`
    createdEmails.push(email)
    await getDb().insert(roles).values({ id: secondRoleId, roleCode: id('second-role-code'), name: 'Second Role' })
    const response = await request({ name: 'Created User', email, password: 'password-123', roleIds: [sessionState.roleId, secondRoleId] }, sessionState.cookie)

    expect(response.status).toBe(201)
    const user = (await response.json()).data
    expect(user).toMatchObject({ name: 'Created User' })
    expect(await getDb().select({ roleId: roleAssignments.roleId }).from(roleAssignments).where(eq(roleAssignments.userId, user.id))).toHaveLength(2)
  })

  it('rejects duplicate emails', async () => {
    const sessionState = await createSystemSession(['create-users'])
    const email = `${id('duplicate')}@example.invalid`
    createdEmails.push(email)
    const first = { name: 'First User', email, password: 'password-123', roleIds: [sessionState.roleId] }
    expect((await request(first, sessionState.cookie)).status).toBe(201)

    const second = await request({ ...first, name: 'Second User' }, sessionState.cookie)
    expect(second.status).toBe(409)
  })

  it('requires create-users permission', async () => {
    const actor = await createSystemSession([])
    const email = `${id('denied')}@example.invalid`
    createdEmails.push(email)
    const input = { name: 'Denied', email, password: 'password-123', roleIds: [actor.roleId] }
    expect((await request(input)).status).toBe(401)
    expect((await request(input, actor.cookie)).status).toBe(403)
    expect(await getDb().select().from(users).where(eq(users.email, email))).toHaveLength(0)
  })

  it('rejects duplicate, missing, and inactive initial roles before account creation', async () => {
    const sessionState = await createSystemSession(['create-users'])
    const inactiveRoleId = id('inactive-role')
    extraRoles.push(inactiveRoleId)
    await getDb().insert(roles).values([
      { id: inactiveRoleId, roleCode: id('inactive-role-code'), name: 'Inactive Role', active: false },
    ])
    const cases = [
      { roleIds: [sessionState.roleId, sessionState.roleId], status: 400 },
      { roleIds: [id('missing-role')], status: 422 },
      { roleIds: [inactiveRoleId], status: 422 },
    ]
    for (const testCase of cases) {
      const email = `${id('rejected')}@example.invalid`
      createdEmails.push(email)
      const response = await request({ name: 'Rejected User', email, password: 'password-123', roleIds: testCase.roleIds }, sessionState.cookie)
      expect(response.status).toBe(testCase.status)
      expect(await getDb().select({ id: users.id }).from(users).where(eq(users.email, email))).toHaveLength(0)
    }
  })

  it('deletes sessions when an active user is disabled', async () => {
    const sessionState = await createSystemSession(['update-users'])
    const second = await getAuth().api.signInEmail({
      body: { email: sessionState.email, password: 'test-password' },
      returnHeaders: true,
    })
    const secondCookie = second.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect((await app.request('/me', { headers: { Cookie: sessionState.cookie } })).status).toBe(200)
    const fileRequest = () => app.request('/files/object', { headers: { Cookie: secondCookie } })
    expect((await fileRequest()).status).toBe(400)
    const before = await getDb().select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, sessionState.userId))
    expect(before).toHaveLength(2)
    const response = await app.request(`/users/update/${sessionState.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: sessionState.cookie },
      body: JSON.stringify({ statusCode: 'non_active' }),
    })
    expect(response.status).toBe(200)
    expect(await getDb().select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, sessionState.userId))).toHaveLength(0)
    expect((await app.request('/me', { headers: { Cookie: sessionState.cookie } })).status).toBe(401)
    expect((await fileRequest()).status).toBe(401)
  })

  it('paginates users that match the name or email search and status filter', async () => {
    const { cookie } = await createSystemSession(['list-users'], 'user-list')
    const term = id('search')
    const rows = [
      { id: id('email-match'), name: 'B User', email: `${term}@example.invalid`, statusCode: 'active' },
      { id: id('name-match'), name: `A ${term}`, email: `${id('email')}@example.invalid`, statusCode: 'active' },
      { id: id('inactive'), name: `A ${term}`, email: `${id('email')}@example.invalid`, statusCode: 'non_active' },
      { id: term, name: 'Unmatched User', email: `${id('email')}@example.invalid`, statusCode: 'active' },
    ] as const
    await getDb().insert(users).values([...rows])
    try {
      const list = (page: number, order = 'asc') => app.request(`/users/list?search=${term}&statusCode=active&pageSize=1&page=${page}&order=${order}`, { headers: { Cookie: cookie } })
      const first = await list(1)
      const second = await list(2)
      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      expect(await first.json()).toMatchObject({ data: [{ id: rows[1].id }], meta: { page: 1, pageSize: 1, total: 2 } })
      expect(await second.json()).toMatchObject({ data: [{ id: rows[0].id }], meta: { page: 2, pageSize: 1, total: 2 } })
      const descending = await list(1, 'desc')
      expect(descending.status).toBe(200)
      expect(await descending.json()).toMatchObject({ data: [{ id: rows[0].id }], meta: { page: 1, pageSize: 1, total: 2 } })
    } finally {
      await getDb().delete(users).where(inArray(users.id, rows.map((row) => row.id)))
    }
  })
})
