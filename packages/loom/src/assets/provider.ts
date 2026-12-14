import { hasInjectionContext, inject } from 'vue'
import { frameworkAdaptersKey } from '../adapters/projectAdapters'
import type { AssetAdapter } from './contracts'

const requiredMessage = '[loom] ASSET_ADAPTER_REQUIRED'

export function useAssetAdapter(): AssetAdapter
export function useAssetAdapter(options: { optional: true }): AssetAdapter | undefined
export function useAssetAdapter(options?: { optional?: boolean }): AssetAdapter | undefined {
  const adapter = hasInjectionContext() ? inject(frameworkAdaptersKey, null)?.assets : undefined
  if (!adapter) {
    if (options?.optional) return undefined
    throw new Error(requiredMessage)
  }
  return adapter
}
