import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listFiles, uploadFile } from '../storage'

const fetchMock = vi.fn<typeof fetch>()
const asset = {
  kind: 'file' as const,
  id: 'uploads/report.txt',
  url: 'https://api.test/files/object?key=uploads%2Freport.txt',
  name: 'report.txt',
  mimeType: 'text/plain',
  size: 1,
}
const signedResponse = () => Response.json({ data: { uploadUrl: 'https://minio.test/upload', asset, method: 'PUT', expiresIn: 300, headers: { 'Content-Type': 'text/plain' } } })

describe('web S3 storage adapter', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('presigns, uploads with signed headers, reports progress, and returns the API asset', async () => {
    const file = new File(['x'], 'report.txt', { type: 'text/plain' })
    const signal = new AbortController().signal
    const onProgress = vi.fn()
    fetchMock.mockResolvedValueOnce(signedResponse()).mockResolvedValueOnce(new Response(null))

    await expect(uploadFile(file, { signal, onProgress })).resolves.toEqual(asset)
    expect(fetchMock).toHaveBeenCalledWith('https://minio.test/upload', { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: file, signal })
    expect(onProgress).toHaveBeenCalledWith({ loaded: file.size, total: file.size })
  })

  it('reports direct upload HTTP and network failures', async () => {
    const file = new File(['x'], 'report.txt', { type: 'text/plain' })
    fetchMock.mockResolvedValueOnce(signedResponse()).mockResolvedValueOnce(new Response(null, { status: 500 }))
    await expect(uploadFile(file)).rejects.toThrow('status 500')

    fetchMock.mockResolvedValueOnce(signedResponse()).mockRejectedValueOnce(new TypeError('offline'))
    await expect(uploadFile(file)).rejects.toThrow('network error')
  })

  it('accepts a root folder with no parent in the wire response', async () => {
    const folder = { kind: 'folder', id: 'uploads/docs/', name: 'docs', parentId: null }
    fetchMock.mockResolvedValueOnce(Response.json({ data: [folder, asset], meta: { page: 1, pageSize: 10, total: 2 } }))

    await expect(listFiles('uploads/', new AbortController().signal)).resolves.toEqual([folder, asset])
  })
})
