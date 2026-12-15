import { describe, expect, it } from 'vitest'
import { assetAdapter } from './assets'

const asset = {
  kind: 'file' as const,
  id: 'uploads/a.txt',
  url: 'https://api.test/files/object?key=uploads%2Fa.txt',
  name: 'a.txt',
  size: 1,
  mimeType: 'text/plain',
}

describe('application asset adapter', () => {
  it('accepts the exact API asset object without replacing it', () => {
    expect(assetAdapter.read(asset)).toBe(asset)
  })

  it('rejects raw keys, URLs, aliases, partial objects, and envelopes', () => {
    expect(assetAdapter.read('uploads/a.txt')).toBeNull()
    expect(assetAdapter.read('https://cdn.test/a.txt')).toBeNull()
    expect(assetAdapter.read({ key: asset.id, url: asset.url, name: asset.name })).toBeNull()
    expect(assetAdapter.read({ ...asset, url: '/files/a.txt' })).toBeNull()
    expect(assetAdapter.read({ data: asset })).toBeNull()
    expect(assetAdapter.read([asset])).toBeNull()
  })

  it('uses the exact URL for previews', () => {
    expect(assetAdapter.preview(asset)).toEqual({ imageURL: asset.url, thumbnailURL: asset.url })
  })
})
