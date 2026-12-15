import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app'
import { closeTestDb, createSystemSession } from '../testing/session'
import { createPresignedDownload, createPresignedUpload, deleteObject, listObjects } from '../storage/s3'

vi.mock('../storage/s3', () => ({ createPresignedDownload: vi.fn(), createPresignedUpload: vi.fn(), deleteObject: vi.fn(), listObjects: vi.fn() }))
const [signer, downloader, remover, lister] = [vi.mocked(createPresignedUpload), vi.mocked(createPresignedDownload), vi.mocked(deleteObject), vi.mocked(listObjects)]
let sessionCookie = ''

const req = (path: string, method: string, body?: unknown, cookie = sessionCookie) => {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (cookie) headers.set('Cookie', cookie)
  return app.request(path, { method, headers, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) })
}
const presign = (body: unknown, cookie = sessionCookie) => req('/files/presigned-url', 'POST', body, cookie)

describe('file upload presign route', () => {
  beforeAll(async () => { sessionCookie = (await createSystemSession([], 'files')).cookie })
  beforeEach(() => {
    signer.mockReset().mockResolvedValue({ url: 'https://storage.test/upload', expiresIn: 900 })
    downloader.mockReset().mockResolvedValue({ url: 'https://storage.test/download', expiresIn: 900 })
    remover.mockReset().mockResolvedValue(undefined)
    lister.mockReset().mockResolvedValue({ CommonPrefixes: [], Contents: [] })
  })
  afterAll(() => closeTestDb())

  it('requires an authenticated session', async () => {
    expect((await presign({ filename: 'report.txt', contentType: 'text/plain', size: 12 }, '')).status).toBe(401)
    expect(signer).not.toHaveBeenCalled()
  })

  it('returns a server-generated direct upload URL', async () => {
    const res = await presign({ filename: '../../secret.txt', contentType: 'text/plain', size: 12 })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      data: { uploadUrl: 'https://storage.test/upload', method: 'PUT', headers: { 'Content-Type': 'text/plain' }, expiresIn: 900, asset: { kind: 'file', name: expect.stringMatching(/\.txt$/), mimeType: 'text/plain', size: 12 } },
    })
    const call = signer.mock.calls[0]?.[0]
    expect(call?.key).toMatch(/^uploads\/[0-9a-f-]+\.txt$/)
    expect(call?.key).not.toContain('secret')
    expect(call?.contentType).toBe('text/plain')
  })

  it('rejects invalid upload metadata before signing', async () => {
    for (const body of ['{not-json', {}, { filename: 'report.txt', contentType: 'textplain', size: 12 }, { filename: 'report.txt', contentType: 'text/plain', size: 0 }, { filename: 'report.txt', contentType: 'text/plain', size: 25 * 1024 * 1024 + 1 }]) {
      signer.mockClear()
      expect((await presign(body)).status).toBe(400)
      expect(signer).not.toHaveBeenCalled()
    }
  })

  it('hides signer failures behind the internal error contract', async () => {
    signer.mockRejectedValueOnce(new Error('storage secret should not leak'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const res = await presign({ filename: 'report.txt', contentType: 'text/plain', size: 12 })
      expect(res.status).toBe(500)
      const body = await res.json()
      expect(body).toEqual({ error: 'internal_error' })
      expect(JSON.stringify(body)).not.toContain('storage secret')
    } finally { log.mockRestore() }
  })

  it('paginates across storage pages and counts files and folders', async () => {
    lister.mockResolvedValueOnce({ CommonPrefixes: [{ Prefix: 'uploads/images/' }], NextContinuationToken: 'next' })
    lister.mockResolvedValueOnce({ Contents: [{ Key: 'uploads/report.txt', Size: 12, LastModified: new Date('2026-08-10T00:00:00.000Z') }] })
    const res = await req('/files?prefix=uploads/&page=2&pageSize=1', 'GET')
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      data: [{ id: 'uploads/report.txt', kind: 'file', name: 'report.txt', mimeType: 'text/plain', size: 12, url: 'http://localhost/files/object?key=uploads%2Freport.txt' }],
      meta: { page: 2, pageSize: 1, total: 2 },
    })
    expect(lister).toHaveBeenLastCalledWith('uploads/', 'next')
  })

  it('redirects authenticated display requests to a signed GET URL', async () => {
    const res = await req('/files/object?key=uploads%2Freport.txt', 'GET')
    expect([res.status, res.headers.get('Cache-Control'), res.headers.get('Location')]).toEqual([302, 'private, max-age=600', 'https://storage.test/download'])
    expect(downloader).toHaveBeenCalledWith('uploads/report.txt')
  })

  it('deletes an authenticated object after validating its key', async () => {
    const res = await req('/files/object', 'DELETE', { key: 'uploads/report.txt' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(remover).toHaveBeenCalledWith('uploads/report.txt')
    for (const key of ['https://files.test/report.txt', 'report.txt', 'uploads/nested/report.txt', 'uploads/../report.txt']) {
      expect((await req(`/files/object?key=${encodeURIComponent(key)}`, 'GET')).status).toBe(400)
      expect((await req('/files/object', 'DELETE', { key })).status).toBe(400)
    }
    expect(downloader).toHaveBeenCalledTimes(0)
    expect(remover).toHaveBeenCalledTimes(1)
  })
})
