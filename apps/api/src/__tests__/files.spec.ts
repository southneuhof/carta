import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { app } from '../app'
import { getDb, runInTransaction } from '../db'
import { attachFile, registerFileOwnerAuthorizer } from '../routes/(authenticated)/files/ownership'
import { storedFiles } from '../routes/(authenticated)/files/schema'
import { closeTestDb, createSystemSession } from '../testing/session'

const file = { filename: 'report.txt', contentType: 'text/plain', size: 12 }
const storagePrefix = 'https://storage.test:8443/s3/bucket/'
let owner: Awaited<ReturnType<typeof createSystemSession>>
let other: Awaited<ReturnType<typeof createSystemSession>>
const cleanups: (() => void)[] = []
const fetchS3 = vi.fn<typeof globalThis.fetch>()

function listXml(options: { prefixes?: string[]; keys?: Array<{ key: string; size: number }>; nextToken?: string }) {
  const prefixes = (options.prefixes ?? []).map((p) => `<CommonPrefixes><Prefix>${p}</Prefix></CommonPrefixes>`).join('')
  const contents = (options.keys ?? []).map((k) => `<Contents><Key>${k.key}</Key><Size>${k.size}</Size></Contents>`).join('')
  const token = options.nextToken ? `<IsTruncated>true</IsTruncated><NextContinuationToken>${options.nextToken}</NextContinuationToken>` : '<IsTruncated>false</IsTruncated>'
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">${token}${prefixes}${contents}</ListBucketResult>`)
}

beforeAll(async () => {
  owner = await createSystemSession([], 'files-owner')
  other = await createSystemSession([], 'files-other')
})
afterAll(closeTestDb)
beforeEach(() => {
  fetchS3.mockReset()
  vi.stubEnv('S3_ENDPOINT', 'https://storage.test:8443/s3')
  vi.stubEnv('S3_BUCKET', 'bucket')
  vi.stubEnv('S3_ACCESS_KEY', 'example')
  vi.stubEnv('S3_SECRET_KEY', 'secret')
  vi.stubGlobal('fetch', fetchS3)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  for (const dispose of cleanups.splice(0)) dispose()
})

const req = (path: string, method = 'GET', body?: unknown, cookie = owner.cookie) =>
  app.request('/files' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

it('authenticates, validates, and signs uploads while hiding signer failures', async () => {
  expect((await req('/presigned-url', 'POST', file, '')).status).toBe(401)
  for (const bad of ['{not-json', { ...file, contentType: 'textplain' }, { ...file, size: 0 }, { ...file, size: 25 * 1024 * 1024 + 1 }]) {
    expect((await req('/presigned-url', 'POST', bad)).status).toBe(400)
  }

  const ok = await req('/presigned-url', 'POST', { ...file, filename: '../../secret.txt' })
  expect(ok.status).toBe(200)
  const { data } = await ok.json()
  expect(data).toMatchObject({ method: 'PUT', headers: { 'Content-Type': 'text/plain' } })
  expect(data.asset.id).toMatch(/^uploads\/[0-9a-f-]+\.txt$/)
  expect(data.uploadUrl.startsWith(`${storagePrefix}${data.asset.id}?`)).toBe(true)
  expect(new URL(data.uploadUrl).searchParams.get('X-Amz-Signature')).toBeTruthy()
  const [stored] = await getDb().select().from(storedFiles).where(eq(storedFiles.key, data.asset.id))
  expect(stored).toMatchObject({ key: data.asset.id, uploadedByUserId: owner.userId, status: 'pending' })

  vi.stubEnv('S3_SECRET_KEY', '')
  const failed = await req('/presigned-url', 'POST', file)
  expect(failed.status).toBe(500)
  expect(await failed.json()).toEqual({ error: 'internal_error' })
  await getDb().delete(storedFiles).where(eq(storedFiles.key, data.asset.id))
})

it('enforces file ownership on listing, download, attachment, and deletion', async () => {
  const presigned = await (await req('/presigned-url', 'POST', file)).json()
  const key: string = presigned.data.asset.id

  fetchS3
    .mockResolvedValueOnce(listXml({ prefixes: ['uploads/images/'], nextToken: 'next' }))
    .mockResolvedValueOnce(listXml({ keys: [{ key, size: 12 }, { key: 'uploads/untracked.txt', size: 8 }] }))
  const listed = await req('?prefix=uploads/&page=2&pageSize=1')
  expect(listed.status).toBe(200)
  expect(await listed.json()).toMatchObject({
    data: [{ id: key, kind: 'file', name: key.slice('uploads/'.length), mimeType: file.contentType, size: 12, url: `http://localhost/files/object?key=${encodeURIComponent(key)}` }],
    meta: { page: 2, pageSize: 1, total: 2 },
  })

  fetchS3.mockResolvedValueOnce(listXml({ keys: [{ key, size: 12 }] }))
  const otherList = await req('?prefix=uploads/', 'GET', undefined, other.cookie)
  expect(await otherList.json()).toMatchObject({ data: [], meta: { total: 0 } })

  fetchS3.mockClear()
  expect((await req(`/object?key=${encodeURIComponent(key)}`, 'GET', undefined, other.cookie)).status).toBe(403)
  expect((await req('/object', 'DELETE', { key }, other.cookie)).status).toBe(403)
  expect((await req('/object?key=uploads%2Fmissing.txt')).status).toBe(404)
  expect((await req('/object', 'DELETE', { key: 'uploads/missing.txt' })).status).toBe(404)
  expect(fetchS3).not.toHaveBeenCalled()

  const redirect = await req(`/object?key=${encodeURIComponent(key)}`)
  expect(redirect.status).toBe(302)
  expect(redirect.headers.get('Cache-Control')).toBe('private, max-age=600')
  const location = redirect.headers.get('Location') ?? ''
  expect(location.startsWith(`${storagePrefix}${key}?`)).toBe(true)
  expect(new URL(location).searchParams.get('X-Amz-Signature')).toBeTruthy()

  for (const invalid of ['https://files.test/report.txt', 'uploads/nested/report.txt', 'uploads/../report.txt']) {
    expect((await req('/object?key=' + encodeURIComponent(invalid))).status).toBe(400)
    expect((await req('/object', 'DELETE', { key: invalid })).status).toBe(400)
  }

  fetchS3.mockResolvedValueOnce(new Response(null, { status: 204 }))
  expect((await req('/object', 'DELETE', { key })).status).toBe(200)
  expect(fetchS3).toHaveBeenCalledOnce()
  expect(fetchS3.mock.calls[0]?.[0]).toBe(`${storagePrefix}${key}`)
  expect((fetchS3.mock.calls[0]?.[1] as RequestInit | undefined)?.method).toBe('DELETE')
  expect(await getDb().select().from(storedFiles).where(eq(storedFiles.key, key))).toEqual([])
})

it('attaches pending files transactionally and enforces owner authorization for attached files', async () => {
  const presigned = await (await req('/presigned-url', 'POST', file)).json()
  const key: string = presigned.data.asset.id

  try {
    await expect(attachFile({ key, actorUserId: other.userId, ownerType: 'reports', ownerId: 'rep-1' }))
      .rejects.toMatchObject({ status: 403, code: 'forbidden' })

    await expect(runInTransaction(async () => {
      await attachFile({ key, actorUserId: owner.userId, ownerType: 'reports', ownerId: 'rep-1' })
      throw new Error('abort-attach')
    })).rejects.toThrow('abort-attach')
    expect((await getDb().select().from(storedFiles).where(eq(storedFiles.key, key)))[0]).toMatchObject({ status: 'pending', ownerId: null })

    await runInTransaction(async () => {
      await attachFile({ key, actorUserId: owner.userId, ownerType: 'reports', ownerId: 'rep-1' })
    })
    await expect(attachFile({ key, actorUserId: owner.userId, ownerType: 'reports', ownerId: 'rep-1' }))
      .resolves.toMatchObject({ status: 'attached', ownerId: 'rep-1' })
    await expect(attachFile({ key, actorUserId: owner.userId, ownerType: 'reports', ownerId: 'rep-2' }))
      .rejects.toMatchObject({ status: 409, code: 'conflict' })

    fetchS3.mockClear()
    expect((await req('/object', 'DELETE', { key })).status).toBe(409)
    expect(fetchS3).not.toHaveBeenCalled()

    cleanups.push(registerFileOwnerAuthorizer('reports', (ownerId, identity) => ownerId === 'rep-1' && identity.userId === other.userId))
    expect((await req(`/object?key=${encodeURIComponent(key)}`)).status).toBe(403)
    expect((await req(`/object?key=${encodeURIComponent(key)}`, 'GET', undefined, other.cookie)).status).toBe(302)
  } finally {
    await getDb().delete(storedFiles).where(eq(storedFiles.key, key))
  }
})
