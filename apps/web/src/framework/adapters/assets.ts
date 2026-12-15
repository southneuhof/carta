import type { AssetAdapter, AssetValue } from '@southneuhof/loom'
import { storedAssetSchema, uploadFile } from './storage'

export const assetAdapter: AssetAdapter = {
  read(value) {
    return storedAssetSchema.safeParse(value).success ? (value as AssetValue) : null
  },
  preview: ({ url }) => ({ imageURL: url, thumbnailURL: url }),
  async upload(blob, context) {
    if (!(blob instanceof File)) throw new Error('Input upload requires a File.')
    return uploadFile(blob, context)
  },
}
