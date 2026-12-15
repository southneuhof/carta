import { describe, expect, it } from 'vitest'
import { defineRoute } from '@southneuhof/sprindle'
import { createApp } from '../create-app'
import { projectImage, runWithAssetRequestUrl, storedAsset } from './assets'

const apiOrigin = 'https://api.test:3000/projects/1'

describe('stored asset contract', () => {
  it('maps an upload key with the active request origin and metadata and rejects invalid contexts/keys', () => {
    expect(runWithAssetRequestUrl(apiOrigin, () => storedAsset('uploads/report.pdf', {
      size: 12, updatedAt: new Date('2026-08-27T00:00:00.000Z'), metadata: { contentType: 'application/pdf' },
    }))).toEqual({
      kind: 'file', id: 'uploads/report.pdf', url: 'https://api.test:3000/files/object?key=uploads%2Freport.pdf',
      name: 'report.pdf', mimeType: 'application/pdf', size: 12, updatedAt: '2026-08-27T00:00:00.000Z', metadata: { contentType: 'application/pdf' },
    })
    expect(() => storedAsset('uploads/report.pdf')).toThrow(/active request URL/)
    expect(() => runWithAssetRequestUrl(apiOrigin, () => storedAsset('https://files.test/report.pdf'))).toThrow()
  })

  it('keeps request origins isolated across concurrent projections', async () => {
    const [first, second] = await Promise.all([
      runWithAssetRequestUrl('https://api-one.test:3000/one', async () => { await Promise.resolve(); return storedAsset('uploads/one.jpg') }),
      runWithAssetRequestUrl('https://api-two.test:4000/two', async () => { await Promise.resolve(); return storedAsset('uploads/two.jpg') }),
    ])
    expect([first.url, second.url]).toEqual([
      'https://api-one.test:3000/files/object?key=uploads%2Fone.jpg',
      'https://api-two.test:4000/files/object?key=uploads%2Ftwo.jpg',
    ])
  })

  it('projects assets explicitly and preserves upload-shaped text in JSON responses', async () => {
    const route = defineRoute({ action: ({ c }) => c.json(projectImage({ image: 'uploads/installed.jpg', text: 'uploads/plain-text.jpg' })) })
    const app = createApp([{ sourcePath: 'probe/+server.ts', httpPath: '/probe', scopes: [], handlers: { GET: route } }])
    const res = await app.request('https://api.test:3000/probe')
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({
      image: expect.objectContaining({ id: 'uploads/installed.jpg', url: 'https://api.test:3000/files/object?key=uploads%2Finstalled.jpg' }),
      text: 'uploads/plain-text.jpg',
    })
  })
})
