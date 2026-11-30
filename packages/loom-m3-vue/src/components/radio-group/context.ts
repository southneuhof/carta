import type { Orientation } from '@southneuhof/loom-m3-core'
import type { InjectionKey, Ref } from 'vue'

export const radioGroupContext: InjectionKey<{
  orientation: Readonly<Ref<Orientation>>
  disabled: Readonly<Ref<boolean>>
}> = Symbol('radioGroup')
