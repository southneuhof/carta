import { useContext, type ReactNode } from 'react'
import { close } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Button } from '@ui-sdk/react/button'
import { Icon } from '../lib/CloseIcon'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { PolymorphicAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { ComboboxContext, ComboboxField } from './Combobox'

export interface ComboboxCancelProps extends PolymorphicAttributes<'button'>, PrimitiveOptions {
  icon?: ReactNode
}

export function ComboboxCancel({ as = 'button', asChild, className, disabled, children, icon, onClick, ...props }: ComboboxCancelProps) {
  const root = useContext(ComboboxContext)
  const field = useContext(ComboboxField)
  useRipple()
  return <Button {...props} type="button" disabled={disabled || field?.disabled || root?.disabled}
    data-slot="combobox-cancel" data-m3-action="combobox-cancel" className={cn('m3-state-layer m3-focus-ring', className)}
    aria-label={props['aria-label'] ?? 'Clear search'} onClick={event => {
      onClick?.(event)
      if (!event.defaultPrevented) root?.clearSearch()
    }} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild}>
        {children ?? icon ?? <Icon icon={close} data-slot="combobox-close" glyphSlot="combobox-close-glyph" width="20" height="20" />}
      </Primitive>
    )} />
}
