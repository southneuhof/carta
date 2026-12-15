import { describe, expect, it } from 'vitest'
import { z } from 'zod/v4'
import { selectionQuery, selectionValues, storedAssetInput, storedAssetSchema } from './schema'

describe('stored asset', () => {
  const asset = {
    kind: 'file' as const, id: 'uploads/photo-1.jpg', url: 'https://api.test/files/object?key=uploads%2Fphoto-1.jpg',
    name: 'photo-1.jpg', mimeType: 'image/jpeg', size: 12, updatedAt: '2026-08-27T00:00:00.000Z', metadata: { source: 'upload' },
  }

  it('requires one strict browser-safe file object and stores only the validated id', () => {
    expect(storedAssetSchema.parse(asset)).toEqual(asset)
    for (const bad of [{ ...asset, extra: true }, 'uploads/photo-1.jpg', 'https://files.test/photo.jpg', { ...asset, id: 'photo.jpg' }, { ...asset, url: '/files/photo.jpg' }, { ...asset, name: '' }]) {
      expect(storedAssetSchema.safeParse(bad).success).toBe(false)
    }
    expect(storedAssetInput.parse(asset)).toBe(asset.id)
    expect(storedAssetInput.nullable().parse(null)).toBeNull()
    expect(storedAssetInput.array().parse([asset, { ...asset, id: 'uploads/second.pdf' }])).toEqual(['uploads/photo-1.jpg', 'uploads/second.pdf'])
    expect(storedAssetInput.parse({ ...asset, name: 'client name', url: 'https://client.test/file' })).toBe(asset.id)
  })
})

describe('selection values', () => {
  const item = z.object({ userProjectId: z.string().trim().min(1), permission_name: z.string().trim().min(1) })

  it('keeps arbitrary item keys, strips undeclared keys, rejects scalars, and decodes JSON queries', () => {
    const values = [{ userProjectId: 'project-user-1', permission_name: 'view-projects' }]
    expect(selectionValues(item).parse([{ ...values[0], ignored: true }])).toEqual(values)
    expect(selectionValues(item).safeParse(['project-user-1']).success).toBe(false)
    const query = selectionQuery(item)
    expect(query.parse(JSON.stringify(values))).toEqual(values)
    expect(query.parse(values)).toEqual(values)
    expect(query.safeParse('{not-json').success).toBe(false)
    expect(query.safeParse(JSON.stringify([{ userProjectId: 'project-user-1', permission_name: 1 }])).success).toBe(false)
  })
})
