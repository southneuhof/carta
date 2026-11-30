import { useRef, type ReactNode } from 'react'
import type { ActionSize, ButtonGroupType, ButtonGroupVariant, Orientation } from '@southneuhof/loom-m3-core'
import './ButtonGroup.css'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isSelection, useWebValue } from '../lib/use-web-value'
export interface ButtonGroupProps extends HTMLAttributes<
  'div',
  'variant' | 'size' | 'orientation' | 'type' | 'modelValue' | 'disabled' | 'children'
> {
  variant?: ButtonGroupVariant
  size?: ActionSize
  orientation?: Orientation
  type?: ButtonGroupType
  modelValue?: string | string[] | null
  defaultValue?: string | string[]
  onValueChange?: (value: string | string[] | undefined) => void
  disabled?: boolean

  children?: ReactNode
}
async function register() {
  await import('@southneuhof/loom-m3-core/dom/button-group-selection.ts')
}
export function ButtonGroup({ children, ...props }: ButtonGroupProps) {
  useWebParts(register)
  const {
    variant = 'standard',
    size = 'sm',
    orientation = 'horizontal',
    type = 'single',
    modelValue,
    defaultValue,
    onValueChange,
    disabled,
    ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  const initial = modelValue === undefined ? defaultValue : modelValue
  useWebValue(host, 'value', modelValue, undefined, isSelection)
  return (
    <fieldset disabled={disabled} className="button-group-field" data-loom-button-group="">
      <loom-button-group
        ref={host}
        role="group"
        {...attributes}
        data-slot="button-group"
        onvaluechange={(event: CustomEvent<{ value?: string | string[] }>) => {
          if (event.target === event.currentTarget) onValueChange?.(event.detail.value)
        }}
        data-variant={variant}
        data-size={size}
        data-orientation={orientation}
        data-selection={type}
        data-value={
          initial === undefined
            ? undefined
            : JSON.stringify(Array.isArray(initial) ? initial : initial === null ? [] : [initial])
        }
        data-disabled={disabled ? '' : undefined}
        data-loom-button-group=""
      >
        {children}
      </loom-button-group>
    </fieldset>
  )
}
