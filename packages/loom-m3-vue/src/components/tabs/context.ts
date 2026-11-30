import type { InjectionKey, Ref } from 'vue'

export type TabValue = string | number

export const tabsContext: InjectionKey<{
  loop: Ref<boolean>
  unmountOnHide: () => boolean
}> = Symbol('Tabs')

export function tabKey(value: TabValue): string {
  return typeof value === 'number' ? `n:${value}` : `s:${value}`
}

export function tabValue(key: string | null): TabValue | undefined {
  if (key === null) return undefined
  return key.startsWith('n:') ? Number(key.slice(2)) : key.slice(2)
}
