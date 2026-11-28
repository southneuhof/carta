import type { InjectionKey, Ref } from 'vue'

export type ChipSelection = 'none' | 'single' | 'multiple'

export const chipGroupContext: InjectionKey<{
  selection: Readonly<Ref<ChipSelection>>
  disabled: Readonly<Ref<boolean>>
  modelValue: Ref<string | string[] | undefined>
}> = Symbol('chipGroup')
