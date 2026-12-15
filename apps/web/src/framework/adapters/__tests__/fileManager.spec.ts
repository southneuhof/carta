import { describe, expect, it } from 'vitest'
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

describe('file manager value adapter', () => {
  it('round trips an exact API asset without aliases', async () => {
    const managed = await fileManagerOptions.values.fromModel(asset)
    expect(managed).toMatchObject({
      kind: 'file',
      id: asset.id,
      previewUrl: asset.url,
      name: 'a.png',
      mimeType: 'image/png',
    })
    if (!managed) throw new Error('The file manager rejected a valid asset.')
    await expect(fileManagerOptions.values.toModel(managed)).resolves.toEqual(asset)
    await expect(fileManagerOptions.values.fromModel({ ...asset, url: '/files/a.png' })).rejects.toThrow()
  })

  it('keeps folders out of model values', async () => {
    await expect(fileManagerOptions.values.toModel({ kind: 'folder', id: 'uploads/folder/', name: 'folder' })).rejects.toThrow()
  })
})
