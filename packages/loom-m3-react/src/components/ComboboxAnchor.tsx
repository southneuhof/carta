import { useContext } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { ComboboxContext, ComboboxField } from './Combobox'

export interface ComboboxAnchorProps extends HTMLAttributes<'div'> {
  variant?: FieldVariant
  error?: boolean
  disabled?: boolean
}

export function ComboboxAnchor({ variant = 'outlined', error, disabled, children, className, ...props }: ComboboxAnchorProps) {
  const root = useContext(ComboboxContext)
  const field = { invalid: resolveFieldState({ error }).invalid, disabled: Boolean(disabled || root?.disabled) }
  return (
    <ComboboxField.Provider value={field}>
      <div {...props} ref={root?.setAnchor} data-slot="combobox-anchor" data-variant={variant}
        data-invalid={field.invalid || undefined} data-disabled={field.disabled || undefined} className={cn(className)}>
        {variant === 'outlined' ? <fieldset data-slot="combobox-outline" aria-hidden="true" />
          : <span data-slot="combobox-indicator" aria-hidden="true" />}
        {children}
      </div>
    </ComboboxField.Provider>
  )
}
