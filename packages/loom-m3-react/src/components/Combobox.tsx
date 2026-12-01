import { useRef, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isBoolean, isSelection, isString, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'

type ComboboxValue = string | string[] | null

export interface ComboboxProps extends HTMLAttributes<
  'div',
  | 'modelValue'
  | 'defaultValue'
  | 'open'
  | 'multiple'
  | 'disabled'
  | 'name'
  | 'required'
  | 'ignoreFilter'
  | 'openOnFocus'
  | 'openOnClick'
  | 'resetSearchTermOnBlur'
  | 'resetSearchTermOnSelect'
  | 'resetModelValueOnClear'
  | 'children'
> {
  modelValue?: ComboboxValue
  defaultValue?: ComboboxValue
  onValueChange?: WebValueChangeHandler<ComboboxValue>
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  defaultQuery?: string
  query?: string
  onQueryChange?: WebValueChangeHandler<string>
  multiple?: boolean
  disabled?: boolean
  name?: string
  required?: boolean
  ignoreFilter?: boolean
  openOnFocus?: boolean
  openOnClick?: boolean
  resetSearchTermOnBlur?: boolean
  resetSearchTermOnSelect?: boolean
  resetModelValueOnClear?: boolean

  children?: ReactNode
}
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
  await import('@ui-sdk/web/combobox')
  const { defineComboboxBehavior } = await import('@southneuhof/loom-m3-web/combobox-behavior')
  defineComboboxBehavior()
}
export function Combobox({ children, ...props }: ComboboxProps) {
  useWebParts(register)
  const {
    modelValue,
    defaultValue,
    onValueChange,
    open,
    defaultOpen,
    onOpenChange,
    query,
    defaultQuery,
    onQueryChange,
    ignoreFilter,
    openOnFocus,
    openOnClick,
    resetSearchTermOnBlur,
    resetSearchTermOnSelect,
    resetModelValueOnClear,
    ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  const initial = modelValue === undefined ? defaultValue : modelValue
  useWebValue(host, 'value', modelValue, onValueChange, isSelection)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  useWebValue(host, 'query', query, onQueryChange, isString)
  return (
    <loom-sdk-slots>
      <loom-combobox-behavior
        data-open-on-focus={openOnFocus ? '' : undefined}
        data-open-on-click={openOnClick ? '' : undefined}
        data-preserve-query-on-blur={resetSearchTermOnBlur === false ? '' : undefined}
        data-preserve-query-on-select={resetSearchTermOnSelect === false ? '' : undefined}
        data-reset-value-on-clear={resetModelValueOnClear ? '' : undefined}
      >
        <ui-combobox
          {...attributes}
          ref={host}
          data-slot="combobox"
          default-open={open ?? defaultOpen}
          default-value={Array.isArray(initial) ? initial.join(',') : initial}
          default-query={query ?? defaultQuery}
          filter={ignoreFilter ? 'false' : undefined}
        >
          {children}
        </ui-combobox>
      </loom-combobox-behavior>
    </loom-sdk-slots>
  )
}
