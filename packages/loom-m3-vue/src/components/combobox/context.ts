import type { InjectionKey, Ref, ShallowRef } from 'vue'
import type { OptionListeners } from '../../lib/option-selection'

export type ComboboxValue = string | number | bigint | Record<string, unknown> | null

export interface ComboboxField {
  invalid: boolean
  disabled: boolean
}

export interface ComboboxContext {
  anchor: ShallowRef<HTMLElement | null>
  input: ShallowRef<HTMLElement | null>
  openOnFocus: () => boolean
  openOnClick: () => boolean
  disabled: () => boolean
  openList: (event: Event) => void
  clearSearch: () => void
  query: ShallowRef<{
    value: () => string | undefined
    update: (value: string) => void
    displayValue: (value: ComboboxValue | null) => string | undefined
  } | undefined>
}

export const comboboxKey: InjectionKey<ComboboxContext> = Symbol('combobox')
export const comboboxFieldKey: InjectionKey<Readonly<Ref<ComboboxField>>> = Symbol('comboboxField')
export const comboboxItemsKey: InjectionKey<OptionListeners<ComboboxValue>> = Symbol('comboboxItems')
