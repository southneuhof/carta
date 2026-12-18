import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app'
import { createMountedFetch } from '../mount'
import { closeTestDb, createSystemSession } from '../testing/session'
import { createPresignedUpload, deleteObject, getStorageTarget, headBucket, listObjects } from './index'

const tempDirs: string[] = []
let session: string

beforeAll(async () => {
  session = (await createSystemSession([], 'local-storage')).cookie
})

afterAll(closeTestDb)

beforeEach(() => {
  const dir = mkdtempSync(join(tmpdir(), 'carta-local-storage-'))
  tempDirs.push(dir)
  vi.stubEnv('S3_ENDPOINT', `local://${dir}`)
  vi.stubEnv('S3_BUCKET', 'carta-test')
  vi.stubEnv('BETTER_AUTH_SECRET', 'local-storage-test-secret-with-32-chars')
  vi.stubEnv('BETTER_AUTH_URL', 'http://localhost')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('local filesystem storage', () => {
  it('supports presigned upload, CORS preflight, listing, signed download, and delete cleanup', async () => {
    await headBucket()
    const payload = Buffer.from('local storage round-trip payload\n', 'utf8')

    const presignResponse = await app.request('/files/presigned-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: session },
      body: JSON.stringify({ filename: 'report.txt', contentType: 'text/plain', size: payload.byteLength }),
    })
    expect(presignResponse.status).toBe(200)
    const presigned = await presignResponse.json() as {
      data: {
        uploadUrl: string
        asset: { id: string; url: string; name: string; mimeType: string }
        method: 'PUT'
        headers: { 'Content-Type': string }
        expiresIn: number
      }
    }
    expect(presigned.data.method).toBe('PUT')
    expect(presigned.data.expiresIn).toBe(900)
    expect(new URL(presigned.data.uploadUrl).pathname).toBe('/_local-storage/object')

    const preflight = await app.request(presigned.data.uploadUrl, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5181',
        'Access-Control-Request-Method': 'PUT',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-origin')).toBe('http://localhost:5181')
    expect(preflight.headers.get('access-control-allow-methods')).toContain('PUT')
    expect(preflight.headers.get('access-control-allow-headers')).toContain('Content-Type')

    const uploadResponse = await app.request(presigned.data.uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': presigned.data.headers['Content-Type'],
        Origin: 'http://localhost:5181',
      },
      body: payload,
    })
    expect(uploadResponse.status).toBe(200)
    expect(uploadResponse.headers.get('access-control-allow-origin')).toBe('http://localhost:5181')

    const listedResponse = await app.request('/files?prefix=uploads/', {
      headers: { Cookie: session },
    })
    expect(listedResponse.status).toBe(200)
    const listed = await listedResponse.json() as {
      data: { id: string; kind: string; size?: number; mimeType?: string }[]
      meta: { total: number }
    }
    expect(listed.meta.total).toBe(1)
    expect(listed.data[0]).toMatchObject({
      id: presigned.data.asset.id,
      kind: 'file',
      size: payload.byteLength,
      mimeType: 'text/plain',
    })

    const redirectResponse = await app.request(`/files/object?key=${encodeURIComponent(presigned.data.asset.id)}`, {
      headers: { Cookie: session },
    })
    expect(redirectResponse.status).toBe(302)
    const signedDownloadUrl = redirectResponse.headers.get('location')
    expect(signedDownloadUrl).toBeTruthy()
    expect(new URL(signedDownloadUrl!).pathname).toBe('/_local-storage/object')

    const downloadResponse = await app.request(signedDownloadUrl!)
    expect(downloadResponse.status).toBe(200)
    expect(downloadResponse.headers.get('content-type')).toBe('text/plain')
    expect(downloadResponse.headers.get('content-length')).toBe(String(payload.byteLength))
    expect(downloadResponse.headers.get('x-content-type-options')).toBe('nosniff')
    expect(Buffer.from(await downloadResponse.arrayBuffer()).equals(payload)).toBe(true)

    const deleteResponse = await app.request('/files/object', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Cookie: session },
      body: JSON.stringify({ key: presigned.data.asset.id }),
    })
    expect(deleteResponse.status).toBe(200)
    expect(await deleteResponse.json()).toEqual({ ok: true })

    const afterDeleteFiles = await app.request('/files?prefix=uploads/', {
      headers: { Cookie: session },
    })
    expect(afterDeleteFiles.status).toBe(200)
    expect(await afterDeleteFiles.json()).toMatchObject({ data: [], meta: { total: 0 } })

    const rootListing = await listObjects('')
    expect(rootListing.Contents).toBeUndefined()
    expect(rootListing.CommonPrefixes).toBeUndefined()

    const missingDownload = await app.request(signedDownloadUrl!)
    expect(missingDownload.status).toBe(404)
  })

  it('enforces signatures, expiry, content-type binding, size limits, path boundaries, and production guard', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-06-01T12:00:00Z'))

    const presignResponse = await app.request('/files/presigned-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: session },
      body: JSON.stringify({ filename: 'check.txt', contentType: 'text/plain', size: 5 }),
    })
    expect(presignResponse.status).toBe(200)
    const { data: signed } = await presignResponse.json() as {
      data: { uploadUrl: string; asset: { id: string } }
    }

    const tamperedUrl = new URL(signed.uploadUrl)
    const originalSig = tamperedUrl.searchParams.get('sig')!
    tamperedUrl.searchParams.set('sig', `${originalSig[0] === 'a' ? 'b' : 'a'}${originalSig.slice(1)}`)
    const tamperedPut = await app.request(tamperedUrl.toString(), {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    })
    expect(tamperedPut.status).toBe(403)

    const wrongTypePut = await app.request(signed.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: 'hello',
    })
    expect(wrongTypePut.status).toBe(400)

    const oversizedHeaderPut = await app.request(signed.uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Length': String(25 * 1024 * 1024 + 1),
      },
      body: 'small',
    })
    expect(oversizedHeaderPut.status).toBe(413)

    let chunksSent = 0
    const chunk = new Uint8Array(1024 * 1024)
    const oversizedStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (chunksSent >= 26) {
          controller.close()
          return
        }
        chunksSent += 1
        controller.enqueue(chunk)
      },
    })
    const oversizedStreamPut = await app.request(
      new Request(signed.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'text/plain' },
        body: oversizedStream,
        duplex: 'half',
      } as RequestInit),
    )
    expect(oversizedStreamPut.status).toBe(413)
    expect((await listObjects('uploads/')).Contents).toBeUndefined()

    const validPut = await app.request(signed.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    })
    expect(validPut.status).toBe(200)

    const redirectResponse = await app.request(`/files/object?key=${encodeURIComponent(signed.asset.id)}`, {
      headers: { Cookie: session },
    })
    const downloadUrl = redirectResponse.headers.get('location')!
    expect((await app.request(downloadUrl)).status).toBe(200)

    const tamperedDownload = new URL(downloadUrl)
    tamperedDownload.searchParams.set('sig', '0'.repeat(64))
    expect((await app.request(tamperedDownload.toString())).status).toBe(403)

    vi.setSystemTime(new Date('2026-06-01T12:16:00Z'))
    expect((await app.request(signed.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: 'late',
    })).status).toBe(403)
    expect((await app.request(downloadUrl)).status).toBe(403)

    for (const badKey of ['../secret.txt', 'uploads/../secret.txt', '.carta-meta/secret.txt']) {
      await expect(createPresignedUpload({ key: badKey, contentType: 'text/plain' })).rejects.toThrow()
      await expect(deleteObject(badKey)).rejects.toThrow()
      const traversalUrl = new URL(downloadUrl)
      traversalUrl.searchParams.set('key', badKey)
      expect((await app.request(traversalUrl.toString())).status).toBe(403)
    }
    await expect(listObjects('uploads/../')).rejects.toThrow()

    vi.stubEnv('NODE_ENV', 'production')
    expect(() => getStorageTarget()).toThrow(
      'Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.',
    )
    await expect(createPresignedUpload({ key: 'uploads/a.txt', contentType: 'text/plain' })).rejects.toThrow(
      'Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.',
    )
  })

  it('generates and serves mounted /_api/_local-storage/object URLs', async () => {
    const mountedFetch = createMountedFetch(app.fetch, { basePath: '/_api' })
    const payload = 'mounted local storage body'

    const presignResponse = await mountedFetch(new Request('https://app.example.test/_api/files/presigned-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: session },
      body: JSON.stringify({ filename: 'mounted.txt', contentType: 'text/plain', size: payload.length }),
    }))
    expect(presignResponse.status).toBe(200)
    const { data: presigned } = await presignResponse.json() as {
      data: { uploadUrl: string; asset: { id: string; url: string } }
    }
    expect(presigned.uploadUrl).toMatch(/^https:\/\/app\.example\.test\/_api\/_local-storage\/object\?/)
    expect(presigned.asset.url).toMatch(/^https:\/\/app\.example\.test\/_api\/files\/object\?/)

    const uploadResponse = await mountedFetch(new Request(presigned.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: payload,
    }))
    expect(uploadResponse.status).toBe(200)

    const redirectResponse = await mountedFetch(new Request(presigned.asset.url, {
      headers: { Cookie: session },
    }))
    expect(redirectResponse.status).toBe(302)
    const downloadUrl = redirectResponse.headers.get('location')!
    expect(downloadUrl).toMatch(/^https:\/\/app\.example\.test\/_api\/_local-storage\/object\?/)

    const downloadResponse = await mountedFetch(new Request(downloadUrl))
    expect(downloadResponse.status).toBe(200)
    expect(await downloadResponse.text()).toBe(payload)
  })
})
