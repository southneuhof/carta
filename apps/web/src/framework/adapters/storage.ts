import type { UploadContext, UploadProgress } from '@southneuhof/loom'
import { api } from '../api'

const signedUploadSchema = api.recordSchema('/files/presigned-url', 'POST')
export const storedAssetSchema = signedUploadSchema.shape.asset
export type StoredAsset = ReturnType<typeof storedAssetSchema.parse>
type SignedUpload = ReturnType<typeof signedUploadSchema.parse>
const loadFiles = api.collection('/files')

async function presign(file: File, signal?: AbortSignal): Promise<SignedUpload> {
  return signedUploadSchema.parse(
    await api.call('POST', '/files/presigned-url', {
      body: {
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        size: file.size,
      },
      signal,
    })
  )
}

async function uploadWithFetch(file: File, signed: SignedUpload, signal?: AbortSignal) {
  const response = await fetch(signed.uploadUrl, { method: signed.method, headers: signed.headers, body: file, signal }).catch((error) => {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error('Direct file upload failed due to a network error.')
  })
  if (!response.ok) throw new Error(`Direct file upload failed (status ${response.status}).`)
}

function uploadWithProgress(file: File, signed: SignedUpload, signal: AbortSignal | undefined, onProgress: (progress: UploadProgress) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const abort = () => xhr.abort()
    function finish(error?: Error) {
      signal?.removeEventListener('abort', abort)
      if (error) return reject(error)
      onProgress({ loaded: file.size, total: file.size })
      resolve()
    }

    if (signal?.aborted) {
      finish(new Error('Direct file upload was aborted.'))
      return
    }
    signal?.addEventListener('abort', abort, { once: true })
    xhr.upload.addEventListener('progress', (event) => {
      const total = event.lengthComputable && event.total > 0 ? event.total : file.size
      onProgress({ loaded: Math.min(event.loaded, total), total })
    })
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) finish()
      else finish(new Error(`Direct file upload failed (status ${xhr.status}).`))
    })
    xhr.addEventListener('error', () => finish(new Error('Direct file upload failed due to a network error.')))
    xhr.addEventListener('abort', () => finish(new Error('Direct file upload was aborted.')))
    xhr.addEventListener('timeout', () => finish(new Error('Direct file upload timed out.')))

    try {
      xhr.open(signed.method, signed.uploadUrl)
      for (const [name, value] of Object.entries(signed.headers)) xhr.setRequestHeader(name, value)
      xhr.send(file)
    } catch {
      finish(new Error('Direct file upload could not be started.'))
    }
  })
}

export async function uploadFile(file: File, context: UploadContext = {}): Promise<StoredAsset> {
  const signed = await presign(file, context.signal)
  if (context.onProgress) await uploadWithProgress(file, signed, context.signal, context.onProgress)
  else await uploadWithFetch(file, signed, context.signal)
  return signed.asset
}

export async function listFiles(prefix: string, signal?: AbortSignal) {
  return (await loadFiles({ query: {}, searchParameters: { prefix }, signal })).data
}

export async function deleteFile(key: string, signal?: AbortSignal) {
  await api.call('DELETE', '/files/object', { body: { key }, signal })
}
