import { useContext, type ReactNode } from 'react'
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxTrigger as Root } from '@ui-sdk/react/combobox'
import { Icon } from '../lib/CloseIcon'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { ComboboxField } from './Combobox'

export interface ComboboxTriggerProps extends HTMLAttributes<'button', 'value'>, PrimitiveOptions {
  icon?: ReactNode
}

export function ComboboxTrigger({ as = 'button', asChild, children, icon, className, disabled, ...props }: ComboboxTriggerProps) {
  const field = useContext(ComboboxField)
  return <Root {...props} disabled={disabled || field?.disabled || undefined} aria-label={props['aria-label'] ?? 'Show options'}
    data-slot="combobox-trigger" className={cn('m3-state-layer m3-focus-ring', className)} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild}>
        {children ?? <span data-slot="combobox-trigger-icon" aria-hidden="true">
          {icon ?? <Icon icon={chevronDown} data-slot="combobox-chevron" glyphSlot="combobox-chevron-glyph" width="24" height="24" />}
        </span>}
      </Primitive>
    )} />
}
