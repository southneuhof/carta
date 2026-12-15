import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { app } from '../app'
import { closeTestDb, createSystemSession } from '../testing/session'
import { createPresignedDownload, createPresignedUpload, deleteObject, listObjects } from '../storage/s3'

vi.mock('../storage/s3')
const upload = vi.mocked(createPresignedUpload)
const download = vi.mocked(createPresignedDownload)
const file = { filename: 'report.txt', contentType: 'text/plain', size: 12 }
const key = 'uploads/report.txt'
let session: string

beforeAll(async () => {
  session = (await createSystemSession([], 'files')).cookie
})
afterAll(closeTestDb)

beforeEach(() => {
  vi.resetAllMocks()
  upload.mockResolvedValue({ url: 'https://storage.test/upload', expiresIn: 900 })
  download.mockResolvedValue({ url: 'https://storage.test/download', expiresIn: 900 })
})

function request(path: string, method = 'GET', body?: unknown, cookie = session) {
  return app.request('/files' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

it('requires authentication before signing', async () => {
  expect((await request('/presigned-url', 'POST', file, '')).status).toBe(401)
  expect(upload).not.toHaveBeenCalled()
})

it('signs a server-generated key and binds the upload content type', async () => {
  const response = await request('/presigned-url', 'POST', { ...file, filename: '../../secret.txt' })
  expect(response.status).toBe(200)
  const { data } = await response.json()
  expect(data).toMatchObject({
    uploadUrl: 'https://storage.test/upload', method: 'PUT', expiresIn: 900,
    headers: { 'Content-Type': 'text/plain' },
    asset: { kind: 'file', name: expect.stringMatching(/\.txt$/), mimeType: 'text/plain', size: 12 },
  })
  expect(data.asset.id).toMatch(/^uploads\/[0-9a-f-]+\.txt$/)
  expect(upload).toHaveBeenCalledWith({ key: data.asset.id, contentType: file.contentType })
})

it('rejects malformed and oversized uploads before signing', async () => {
  for (const input of ['{not-json', {}, { ...file, contentType: 'textplain' }, { ...file, size: 0 }, { ...file, size: 25 * 1024 * 1024 + 1 }]) {
    expect((await request('/presigned-url', 'POST', input)).status).toBe(400)
  }
  expect(upload).not.toHaveBeenCalled()
})

it('hides signer failures', async () => {
  upload.mockRejectedValueOnce(new Error('storage secret'))
  const response = await request('/presigned-url', 'POST', file)
  expect(response.status).toBe(500)
  expect(await response.json()).toEqual({ error: 'internal_error' })
})

it('paginates across storage pages and counts files and folders', async () => {
  vi.mocked(listObjects)
    .mockResolvedValueOnce({ $metadata: {}, CommonPrefixes: [{ Prefix: 'uploads/images/' }], NextContinuationToken: 'next' })
    .mockResolvedValueOnce({ $metadata: {}, Contents: [{ Key: key, Size: 12 }] })
  const response = await request('?prefix=uploads/&page=2&pageSize=1')
  expect(response.status).toBe(200)
  expect(listObjects).toHaveBeenLastCalledWith('uploads/', 'next')
  expect(await response.json()).toMatchObject({
    data: [{ id: key, kind: 'file', name: file.filename, mimeType: file.contentType, size: file.size, url: 'http://localhost/files/object?key=uploads%2Freport.txt' }],
    meta: { page: 2, pageSize: 1, total: 2 },
  })
})

it('redirects authenticated display requests to a privately cached signed URL', async () => {
  const response = await request('/object?key=uploads%2Freport.txt')
  expect(response.status).toBe(302)
  expect(response.headers.get('Cache-Control')).toBe('private, max-age=600')
  expect(response.headers.get('Location')).toBe('https://storage.test/download')
  expect(download).toHaveBeenCalledWith(key)
})

it('validates keys before display or deletion', async () => {
  for (const invalid of ['https://files.test/report.txt', 'report.txt', 'uploads/nested/report.txt', 'uploads/../report.txt']) {
    expect((await request('/object?key=' + encodeURIComponent(invalid))).status).toBe(400)
    expect((await request('/object', 'DELETE', { key: invalid })).status).toBe(400)
  }
  expect(download).not.toHaveBeenCalled()
  expect(deleteObject).not.toHaveBeenCalled()
  const response = await request('/object', 'DELETE', { key })
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
  expect(deleteObject).toHaveBeenCalledOnce()
  expect(deleteObject).toHaveBeenCalledWith(key)
})
