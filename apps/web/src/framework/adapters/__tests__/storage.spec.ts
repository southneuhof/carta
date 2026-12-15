import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assetAdapter } from '../assets'
import { fileManagerOptions } from '../fileManager'

const fetchMock = vi.fn<typeof fetch>()

function presign() {
  fetchMock.mockResolvedValueOnce(
    Response.json({
      data: {
        uploadUrl: 'https://minio.test/upload',
        asset: {
          kind: 'file',
          id: 'uploads/report.txt',
          url: 'https://api.test/files/object?key=uploads%2Freport.txt',
          name: 'report.txt',
          mimeType: 'text/plain',
          size: 1,
        },
        method: 'PUT',
        expiresIn: 300,
        headers: { 'Content-Type': 'text/plain' },
      },
    })
  )
}

describe('web S3 storage adapter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requests a signed URL, sends signed headers directly, and returns the API asset', async () => {
    const file = new File(['x'], 'report.txt', { type: 'text/plain' })
    const signal = new AbortController().signal
    presign()
    fetchMock.mockResolvedValueOnce(new Response(null))

    await expect(fileManagerOptions.operations.upload?.(file, { parentId: 'uploads/', signal })).resolves.toMatchObject({
      previewUrl: 'https://api.test/files/object?key=uploads%2Freport.txt',
      kind: 'file',
      id: 'uploads/report.txt',
      url: 'https://api.test/files/object?key=uploads%2Freport.txt',
      name: 'report.txt',
      mimeType: 'text/plain',
      size: 1,
    })
    expect(fetchMock).toHaveBeenCalledWith('https://minio.test/upload', {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: file,
      signal,
    })
  })

  it('uses XHR for progress and sends the signed header', async () => {
    const file = new File(['x'], 'report.txt', { type: 'text/plain' })
    presign()
    let xhr!: FakeXMLHttpRequest
    class TestXMLHttpRequest extends FakeXMLHttpRequest {
      constructor() {
        super()
        xhr = this
      }
    }
    vi.stubGlobal('XMLHttpRequest', TestXMLHttpRequest)
    const progress = vi.fn()
    const pending = assetAdapter.upload(file, { onProgress: progress })

    await vi.waitFor(() => expect(xhr).toBeDefined())
    xhr.upload.dispatchEvent(Object.assign(new Event('progress'), { loaded: 1, total: 2, lengthComputable: true }))
    expect(progress).toHaveBeenCalledWith({ loaded: 1, total: 2 })
    xhr.status = 200
    xhr.dispatchEvent(new Event('load'))
    await expect(pending).resolves.toMatchObject({ id: 'uploads/report.txt', name: 'report.txt' })

    expect(xhr.open).toHaveBeenCalledWith('PUT', 'https://minio.test/upload')
    expect(xhr.setRequestHeader).toHaveBeenCalledWith('Content-Type', 'text/plain')
    expect(progress).toHaveBeenLastCalledWith({ loaded: file.size, total: file.size })
  })

  it('accepts a root folder with no parent in the wire response', async () => {
    const signal = new AbortController().signal
    const asset = {
      kind: 'file' as const,
      id: 'uploads/report.txt',
      url: 'https://api.test/files/object?key=uploads%2Freport.txt',
      name: 'report.txt',
    }
    const folder = { kind: 'folder', id: 'uploads/docs/', name: 'docs', parentId: null }
    fetchMock.mockResolvedValueOnce(Response.json({ data: [folder, asset], meta: { page: 1, pageSize: 10, total: 2 } }))

    await expect(fileManagerOptions.operations.list({ parentId: null, signal })).resolves.toMatchObject({
      data: [folder, { ...asset, previewUrl: asset.url }],
      meta: { total: 2 },
    })
  })
})

class FakeXMLHttpRequest extends EventTarget {
  upload = new EventTarget()
  status = 0
  open = vi.fn()
  setRequestHeader = vi.fn()
  send = vi.fn()
}
