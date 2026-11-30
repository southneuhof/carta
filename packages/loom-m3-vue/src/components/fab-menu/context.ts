import type { InjectionKey } from 'vue'

export const fabMenuContext: InjectionKey<() => void> = Symbol('fabMenu')
