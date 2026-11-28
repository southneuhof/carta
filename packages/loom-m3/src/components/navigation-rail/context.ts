import type { InjectionKey, Ref } from 'vue'

export const navigationRailContext: InjectionKey<Readonly<Ref<boolean>>> = Symbol('navigationRail')
