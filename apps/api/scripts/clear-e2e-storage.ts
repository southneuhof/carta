import { checkE2eTarget } from './test-target.mjs'
import { deleteObject, listObjects } from '../src/storage/s3'

async function clearPrefix(prefix: string) {
  for (;;) {
    const page = await listObjects(prefix)
    const keys = (page.Contents ?? []).flatMap(({ Key }) => (Key ? [Key] : []))
    const folders = (page.CommonPrefixes ?? []).flatMap(({ Prefix }) => (Prefix ? [Prefix] : []))
    for (const folder of folders) await clearPrefix(folder)
    for (let i = 0; i < keys.length; i += 16) await Promise.all(keys.slice(i, i + 16).map(deleteObject))
    if (!page.IsTruncated) return
    if (!keys.length && !folders.length) throw new Error('E2E storage listing returned an empty truncated page.')
  }
}

export async function clearE2eStorage() {
  const { bucket } = checkE2eTarget()
  if (process.env.S3_BUCKET !== bucket) throw new Error('E2E storage guard refused the configured bucket.')
  await clearPrefix('')
  const remaining = await listObjects('')
  if (remaining.Contents?.length || remaining.CommonPrefixes?.length || remaining.IsTruncated) throw new Error('E2E storage bucket is not empty after clear.')
}

await clearE2eStorage()
console.log('E2E storage clear complete.')
