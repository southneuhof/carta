import {
  createPresignedDownload as s3CreatePresignedDownload,
  createPresignedUpload as s3CreatePresignedUpload,
  deleteObject as s3DeleteObject,
  headBucket as s3HeadBucket,
  listObjects as s3ListObjects,
  type ListObjectsResult,
} from './s3'
import { getStorageTarget } from './target'

export {
  assertStorageAllowed,
  getStorageTarget,
  parseStorageTarget,
  type LocalStorageTarget,
  type S3StorageTarget,
  type StorageTarget,
} from './target'
export type { ListObjectsResult } from './s3'

async function loadLocalStorage() {
  if (process.env.CARTA_PRODUCTION_BUNDLE !== '1') {
    return import('./local')
  }
  throw new Error('Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.')
}

export async function createPresignedUpload(options: { key: string; contentType: string }) {
  const target = getStorageTarget()
  if (target.kind === 'local') {
    const local = await loadLocalStorage()
    return local.createLocalPresignedUpload(target, options)
  }
  return s3CreatePresignedUpload(options, target)
}

export async function createPresignedDownload(key: string) {
  const target = getStorageTarget()
  if (target.kind === 'local') {
    const local = await loadLocalStorage()
    return local.createLocalPresignedDownload(target, key)
  }
  return s3CreatePresignedDownload(key, target)
}

export async function listObjects(prefix: string, continuationToken?: string): Promise<ListObjectsResult> {
  const target = getStorageTarget()
  if (target.kind === 'local') {
    const local = await loadLocalStorage()
    return local.listLocalObjects(target, prefix, continuationToken)
  }
  return s3ListObjects(prefix, continuationToken, target)
}

export async function deleteObject(key: string): Promise<void> {
  const target = getStorageTarget()
  if (target.kind === 'local') {
    const local = await loadLocalStorage()
    return local.deleteLocalObject(target, key)
  }
  return s3DeleteObject(key, target)
}

export async function headBucket(signal = AbortSignal.timeout(15_000)): Promise<void> {
  const target = getStorageTarget()
  if (target.kind === 'local') {
    const local = await loadLocalStorage()
    return local.headLocalBucket(target)
  }
  return s3HeadBucket(target, signal)
}
