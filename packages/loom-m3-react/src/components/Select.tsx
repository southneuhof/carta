import { useRef, type ReactNode } from 'react'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isBoolean, isSelection, isString, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'

type SelectValue = string | string[] | null

export interface SelectProps extends HTMLAttributes<
  'div',
  'defaultValue' | 'modelValue' | 'onValueChange' | 'placeholder' | 'name' | 'disabled' | 'required' | 'multiple' | 'children'
> {
  defaultValue?: SelectValue
  modelValue?: SelectValue
  onValueChange?: WebValueChangeHandler<SelectValue>
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  defaultQuery?: string
  query?: string
  onQueryChange?: WebValueChangeHandler<string>
  placeholder?: string
  name?: string
  disabled?: boolean
  required?: boolean
  multiple?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/select')
}
export function Select({ children, ...props }: SelectProps) {
  useWebParts(register)
  const {
    defaultValue, modelValue, onValueChange, defaultOpen, open, onOpenChange,
    defaultQuery, query, onQueryChange, ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  const initial = modelValue === undefined ? defaultValue : modelValue
  useWebValue(host, 'value', modelValue, onValueChange, isSelection)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  useWebValue(host, 'query', query, onQueryChange, isString)
  return (
    <ui-select
      {...attributes}
      ref={host}
      data-slot="select"
      default-value={Array.isArray(initial) ? initial.join(',') : initial}
      default-open={open ?? defaultOpen}
      default-query={query ?? defaultQuery}
    >
      {children}
    </ui-select>
  )
}
