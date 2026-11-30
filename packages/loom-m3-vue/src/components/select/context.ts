import type { InjectionKey, ShallowRef } from 'vue'
import type { OptionListeners } from '../../lib/option-selection'

export const selectTriggerKey: InjectionKey<ShallowRef<HTMLElement | null>> = Symbol('selectTrigger')
export const selectItemsKey: InjectionKey<OptionListeners<string>> = Symbol('selectItems')
