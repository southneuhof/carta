import { useRef, type ReactNode } from 'react'
import type { Orientation, TabsVariant } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isNullableString, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'
export interface TabsProps extends HTMLAttributes<
  'div',
  'defaultValue' | 'modelValue' | 'onValueChange' | 'orientation' | 'variant' | 'activation' | 'loop' | 'children'
> {
  defaultValue?: string
  modelValue?: string | null
  onValueChange?: WebValueChangeHandler<string | null>
  orientation?: Orientation
  variant?: TabsVariant
  activation?: 'automatic' | 'manual'
  loop?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/tabs')
}
export function Tabs({ children, ...props }: TabsProps) {
  useWebParts(register)
  const { defaultValue, modelValue, onValueChange, variant = 'primary', loop, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'value', modelValue, onValueChange, isNullableString)
  return (
    <ui-tabs
      {...attributes}
      ref={host}
      data-slot="tabs"
      default-value={modelValue === undefined ? defaultValue : modelValue}
      data-variant={variant}
      loop={loop?.toString()}
    >
      {children}
    </ui-tabs>
  )
}
