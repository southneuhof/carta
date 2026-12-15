import { afterEach, describe, expect, it, vi } from 'vitest'
import { assetAdapter } from './assets'

const asset = {
  kind: 'file' as const,
  id: 'uploads/a.txt',
  url: 'https://api.test/files/object?key=uploads%2Fa.txt',
  name: 'a.txt',
  size: 1,
  mimeType: 'text/plain',
}

afterEach(() => vi.unstubAllGlobals())

describe('application asset adapter', () => {
  it('accepts valid API assets and rejects malformed values', () => {
    expect(assetAdapter.read(asset)).toBe(asset)
    for (const invalid of ['uploads/a.txt', 'https://cdn.test/a.txt', { key: asset.id, url: asset.url, name: asset.name }, { ...asset, url: '/files/a.txt' }, { data: asset }, [asset]]) {
      expect(assetAdapter.read(invalid)).toBeNull()
    }
    expect(assetAdapter.preview(asset)).toEqual({ imageURL: asset.url, thumbnailURL: asset.url })
  })

  it('uploads through the presigned flow and reports completion progress', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: { uploadUrl: 'https://minio.test/upload', asset, method: 'PUT', expiresIn: 300, headers: { 'Content-Type': 'text/plain' } } }))
      .mockResolvedValueOnce(new Response(null))
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['x'], 'a.txt', { type: 'text/plain' })
    const signal = new AbortController().signal
    const onProgress = vi.fn()

    await expect(assetAdapter.upload(file, { destination: 'documents', signal, onProgress })).resolves.toEqual(asset)
    expect(onProgress).toHaveBeenCalledWith({ loaded: file.size, total: file.size })
  })
})
