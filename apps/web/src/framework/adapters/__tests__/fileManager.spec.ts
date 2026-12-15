import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileManagerOptions } from '../fileManager'

const asset = {
  kind: 'file' as const,
  id: 'uploads/a.png',
  url: 'https://api.test/files/object?key=uploads%2Fa.png',
  name: 'a.png',
  mimeType: 'image/png',
  size: 12,
  updatedAt: '2026-07-29T00:00:00.000Z',
}

afterEach(() => vi.unstubAllGlobals())

describe('file manager adapter', () => {
  it('round trips valid API assets and rejects invalid models or folders', async () => {
    const managed = await fileManagerOptions.values.fromModel(asset)
    expect(managed).toMatchObject({ kind: 'file', id: asset.id, previewUrl: asset.url, name: 'a.png', mimeType: 'image/png' })
    await expect(fileManagerOptions.values.toModel(managed!)).resolves.toEqual(asset)
    await expect(fileManagerOptions.values.fromModel({ ...asset, url: '/files/a.png' })).rejects.toThrow()
    await expect(fileManagerOptions.values.toModel({ kind: 'folder', id: 'uploads/folder/', name: 'folder' })).rejects.toThrow()
  })

  it('lists and uploads assets through the storage HTTP flow', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: [asset], meta: { page: 1, pageSize: 10, total: 1 } }))
      .mockResolvedValueOnce(Response.json({ data: { uploadUrl: 'https://minio.test/upload', asset, method: 'PUT', expiresIn: 300, headers: { 'Content-Type': 'image/png' } } }))
      .mockResolvedValueOnce(new Response(null))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fileManagerOptions.operations.list({ parentId: 'uploads/', signal: new AbortController().signal })).resolves.toMatchObject({
      data: [{ id: asset.id, name: 'a.png', previewUrl: asset.url }],
      meta: { total: 1, totalPage: 1 },
    })
    await expect(fileManagerOptions.operations.upload?.(new File(['x'], 'a.png', { type: 'image/png' }), { parentId: 'uploads/' })).resolves.toMatchObject({
      id: asset.id,
      previewUrl: asset.url,
    })
  })
})
