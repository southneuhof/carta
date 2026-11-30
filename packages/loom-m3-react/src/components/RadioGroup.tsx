import { useRef, type ReactNode } from 'react'
import type { Orientation } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isNullableString, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'
export interface RadioGroupProps extends HTMLAttributes<
  'div',
  'defaultValue' | 'modelValue' | 'onValueChange' | 'name' | 'disabled' | 'required' | 'orientation' | 'loop' | 'children'
> {
  defaultValue?: string
  modelValue?: string | null
  onValueChange?: WebValueChangeHandler<string | null>
  name?: string
  disabled?: boolean
  required?: boolean
  orientation?: Orientation
  loop?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/radio')
}
export function RadioGroup({ children, ...props }: RadioGroupProps) {
  useWebParts(register)
  const { defaultValue, modelValue, onValueChange, loop, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'value', modelValue, onValueChange, isNullableString)
  return (
    <ui-radio-group
      {...attributes}
      ref={host}
      data-slot="radio-group"
      default-value={modelValue === undefined ? defaultValue : modelValue}
      loop={loop?.toString()}
    >
      {children}
    </ui-radio-group>
  )
}
