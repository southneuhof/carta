import type { ReactNode } from 'react'
import { check } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectItem as Root, SelectItemIndicator, SelectItemText } from '@ui-sdk/react/select'
import { Icon } from '../lib/CloseIcon'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useOptionSelection, type OptionSelectEvent } from '../lib/option-selection'
import { SelectItems } from './Select'

export interface SelectItemProps extends HTMLAttributes<'div', 'onSelect'>, PrimitiveOptions {
  value: string
  disabled?: boolean
  textValue?: string
  onSelect?: (event: OptionSelectEvent<string>) => void
  indicator?: ReactNode
}

export function SelectItem({ value, textValue, onSelect, as, asChild, className, children, indicator, ...props }: SelectItemProps) {
  useOptionSelection(SelectItems, value, event => onSelect?.(event))
  return <Root {...props} value={value} label={textValue} className={cn('m3-state-layer', className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="select-item">
      <SelectItemText data-slot="select-item-text">{children}</SelectItemText>
      <SelectItemIndicator data-slot="select-item-indicator" aria-hidden="true">
        {indicator ?? <Icon icon={check} data-slot="select-item-check" glyphSlot="select-item-check-glyph" width="20" height="20" />}
      </SelectItemIndicator>
    </Primitive>
  )} />
}
