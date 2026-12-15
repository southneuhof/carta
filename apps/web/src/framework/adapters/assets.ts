import type { AssetAdapter, AssetPreview, AssetValue } from '@southneuhof/loom'
import { storedAssetSchema, uploadFile } from './storage'

const readAsset = (value: unknown): AssetValue | null => (storedAssetSchema.safeParse(value).success ? (value as AssetValue) : null)
const preview = ({ url }: AssetValue): AssetPreview => ({ imageURL: url, thumbnailURL: url })

export const assetAdapter: AssetAdapter = {
  read: readAsset,
  preview,
  async upload(blob, { signal, onProgress }) {
    if (!(blob instanceof File)) throw new Error('Input upload requires a File.')
    return (await uploadFile(blob, { signal, onProgress })) as AssetValue
  },
}
