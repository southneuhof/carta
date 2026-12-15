import type { UploadContext } from '@southneuhof/loom'
import { api } from '../api'

const signedUploadSchema = api.recordSchema('/files/presigned-url', 'POST')
export const storedAssetSchema = signedUploadSchema.shape.asset
export type StoredAsset = ReturnType<typeof storedAssetSchema.parse>
const loadFiles = api.collection('/files')

export async function uploadFile(file: File, { signal, onProgress }: UploadContext = {}): Promise<StoredAsset> {
  const signed = signedUploadSchema.parse(
    await api.call('POST', '/files/presigned-url', {
      body: { filename: file.name, contentType: file.type || 'application/octet-stream', size: file.size },
      signal,
    })
  )
  let response: Response
  try {
    response = await fetch(signed.uploadUrl, { method: signed.method, headers: signed.headers, body: file, signal })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error('Direct file upload failed due to a network error.')
  }
  if (!response.ok) throw new Error(`Direct file upload failed (status ${response.status}).`)
  onProgress?.({ loaded: file.size, total: file.size })
  return signed.asset
}

export async function listFiles(prefix: string, signal?: AbortSignal) {
  return (await loadFiles({ query: {}, searchParameters: { prefix }, signal })).data
}

export async function deleteFile(key: string, signal?: AbortSignal) {
  await api.call('DELETE', '/files/object', { body: { key }, signal })
}
