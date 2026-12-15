import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Hono } from 'hono'
import { HttpError } from '@southneuhof/sprindle'
import { z } from 'zod/v4'
import { onError } from '../create-app'

const { putObjectMock, deleteObjectMock, getObjectBytesMock } = vi.hoisted(() => ({
  putObjectMock: vi.fn(),
  deleteObjectMock: vi.fn(),
  getObjectBytesMock: vi.fn(),
}))

vi.mock('./s3', () => ({ putObject: putObjectMock, deleteObject: deleteObjectMock, getObjectBytes: getObjectBytesMock }))

import { readMultipart, streamStoredObject, withUploadedObjects } from './uploads'

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00])
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
const PDF = Buffer.from('%PDF-1.7\n')

describe('storage/uploads', () => {
  beforeEach(() => { putObjectMock.mockReset(); deleteObjectMock.mockReset(); getObjectBytesMock.mockReset() })

  it('parses multipart JSON and magic-byte verified files and rejects spoofed or missing uploads', async () => {
    const app = new Hono().onError(onError)
    app.post('/upload', async (c) => {
      const result = await readMultipart(c, {
        schema: z.object({ title: z.string().min(1) }),
        files: {
          photos: { allow: ['png', 'jpg'], maxCount: 2, maxBytes: 1024 },
          signature: { allow: ['png'], required: true, maxCount: 1, maxBytes: 1024, message: 'Draw a signature.' },
        },
      })
      return c.json({
        title: result.data.title,
        photoFormats: result.files.photos.map((file) => file.extension),
        signatureFormat: result.files.signature[0]?.extension,
      })
    })

    const send = (title: string, entries: Array<[string, File]>) => {
      const form = new FormData()
      form.set('data', JSON.stringify({ title }))
      for (const [field, file] of entries) form.append(field, file)
      return app.request('/upload', { method: 'POST', body: form })
    }

    const ok = await send('Valve leak', [
      ['photos', new File([PNG], 'a.png', { type: 'image/png' })],
      ['photos', new File([JPG], 'b.jpg', { type: 'image/jpeg' })],
      ['signature', new File([PNG], 'sig.png', { type: 'image/png' })],
    ])
    expect(ok.status).toBe(200)
    await expect(ok.json()).resolves.toEqual({ title: 'Valve leak', photoFormats: ['png', 'jpg'], signatureFormat: 'png' })

    const spoofed = await send('Spoofed', [
      ['photos', new File([PDF], 'fake.png', { type: 'image/png' })],
      ['signature', new File([PNG], 'sig.png', { type: 'image/png' })],
    ])
    expect(spoofed.status).toBe(400)
    await expect(spoofed.json()).resolves.toMatchObject({ error: 'validation_error', issues: [{ path: ['photos'] }] })

    const unsigned = await send('Unsigned', [])
    expect(unsigned.status).toBe(400)
    await expect(unsigned.json()).resolves.toMatchObject({ error: 'validation_error', issues: [{ path: ['signature'], message: 'Draw a signature.' }] })
  })

  it('uploads staged files under the prefix and deletes all uploaded objects when save throws', async () => {
    putObjectMock.mockResolvedValue(undefined)
    deleteObjectMock.mockResolvedValue(undefined)
    const files = {
      photos: [
        { field: 'photos', extension: 'png' as const, contentType: 'image/png', bytes: PNG, size: PNG.length },
        { field: 'photos', extension: 'jpg' as const, contentType: 'image/jpeg', bytes: JPG, size: JPG.length },
      ],
      signature: [{ field: 'signature', extension: 'png' as const, contentType: 'image/png', bytes: PNG, size: PNG.length }],
    }

    const saved = await withUploadedObjects(files, { prefix: '/field-ops/', save: async (keys) => ({ id: 'ins-1', keys }) })
    expect(saved.keys.photos).toEqual([expect.stringMatching(/^field-ops\/[0-9a-f-]+\.png$/), expect.stringMatching(/^field-ops\/[0-9a-f-]+\.jpg$/)])
    expect(saved.keys.signature).toEqual([expect.stringMatching(/^field-ops\/[0-9a-f-]+\.png$/)])
    expect(putObjectMock).toHaveBeenCalledTimes(3)
    expect(deleteObjectMock).not.toHaveBeenCalled()

    const uploadedOnFailure: string[] = []
    putObjectMock.mockClear().mockImplementation(async (key: string) => { uploadedOnFailure.push(key) })
    await expect(withUploadedObjects(files, {
      prefix: 'field-ops',
      save: async () => { throw new HttpError(409, 'invalid_transition', { message: 'Stale record.' }) },
    })).rejects.toMatchObject({ status: 409, code: 'invalid_transition' })
    expect(deleteObjectMock.mock.calls.map(([key]) => key)).toEqual(uploadedOnFailure)
  })

  it('streams stored objects with nosniff and visibility-matched caching and rejects missing keys', async () => {
    getObjectBytesMock.mockResolvedValueOnce(PNG)
    const pub = await streamStoredObject('field-ops/photo.png', { visibility: 'public' })
    expect([pub.status, pub.headers.get('Content-Type'), pub.headers.get('X-Content-Type-Options'), pub.headers.get('Cache-Control')])
      .toEqual([200, 'image/png', 'nosniff', 'public, max-age=3600'])
    expect(Buffer.from(await pub.arrayBuffer())).toEqual(PNG)

    getObjectBytesMock.mockResolvedValueOnce(PDF)
    const priv = await streamStoredObject('field-ops/doc.pdf', { visibility: 'private' })
    expect([priv.headers.get('Content-Type'), priv.headers.get('Cache-Control')]).toEqual(['application/pdf', 'private, no-store'])

    getObjectBytesMock.mockRejectedValueOnce(Object.assign(new Error('missing'), { name: 'NoSuchKey' }))
    await expect(streamStoredObject('field-ops/missing.png', { visibility: 'private' })).rejects.toMatchObject({ status: 404 })
    await expect(streamStoredObject('field-ops/script.html', { visibility: 'private' })).rejects.toMatchObject({ status: 404 })
  })
})
