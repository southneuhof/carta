import type { ReactNode } from 'react'
import { check } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxItem as Root, ComboboxItemText } from '@ui-sdk/react/combobox'
import { Icon } from '../lib/CloseIcon'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useOptionSelection, type OptionSelectEvent } from '../lib/option-selection'
import { ComboboxItems, type ComboboxValue } from './Combobox'
import { ComboboxItemIndicator } from './ComboboxItemIndicator'

export interface ComboboxItemProps<T extends ComboboxValue = ComboboxValue> extends HTMLAttributes<'div', 'onSelect'>, PrimitiveOptions {
  value: T
  disabled?: boolean
  textValue?: string
  onSelect?: (event: OptionSelectEvent<T>) => void
  indicator?: ReactNode
}

export function ComboboxItem<T extends ComboboxValue>({
  value, textValue, onSelect, as, asChild, className, children, indicator, ...props
}: ComboboxItemProps<T>) {
  useOptionSelection(ComboboxItems, value, event => onSelect?.(event))
  return <Root {...props} value={value} label={textValue} className={cn('m3-state-layer', className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="combobox-item">
      <ComboboxItemText data-slot="combobox-item-text">{children}</ComboboxItemText>
      <ComboboxItemIndicator>
        {indicator ?? <Icon icon={check} data-slot="combobox-item-check" glyphSlot="combobox-item-check-glyph" width="20" height="20" />}
      </ComboboxItemIndicator>
    </Primitive>
  )} />
}
