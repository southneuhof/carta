import type { ChipSelection } from '@southneuhof/loom-m3-core'
import type { InjectionKey, Ref } from 'vue'

export const chipGroupContext: InjectionKey<{
  selection: Readonly<Ref<ChipSelection>>
  disabled: Readonly<Ref<boolean>>
  modelValue: Ref<string | string[] | undefined>
}> = Symbol('chipGroup')
