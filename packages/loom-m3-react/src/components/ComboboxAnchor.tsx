import { type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxAnchorProps extends HTMLAttributes<
  'div',
  'variant' | 'error' | 'disabled' | 'children'
> {
  variant?: FieldVariant
  error?: boolean
  disabled?: boolean

  children?: ReactNode
}

export function ComboboxAnchor({ children, ...props }: ComboboxAnchorProps) {
  const { variant = 'outlined', error, disabled, ...attributes } = props
  return (
    <div
      {...attributes}
      data-slot="combobox-anchor"
      data-variant={variant}
      data-invalid={error ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      {variant === 'outlined' ? (
        <fieldset data-slot="combobox-outline" aria-hidden="true" />
      ) : (
        <span data-slot="combobox-indicator" aria-hidden="true" />
      )}
      {children}
    </div>
  )
}
