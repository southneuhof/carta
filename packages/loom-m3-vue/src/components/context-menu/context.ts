import type { InjectionKey } from 'vue'

export const contextMenuDelay: InjectionKey<() => number> = Symbol('contextMenuDelay')
