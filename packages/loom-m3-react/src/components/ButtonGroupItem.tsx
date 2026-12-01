import { useContext, useId, type ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Toggle } from '@ui-sdk/react/toggle'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { ButtonGroupContext } from './ButtonGroup'

export interface ButtonGroupItemProps extends HTMLAttributes<'button', 'value'>, PrimitiveOptions {
  value?: string
  selected?: boolean
  leading?: ReactNode
  trailing?: ReactNode
}

export function ButtonGroupItem({
  leading, children, trailing, as = 'button', asChild, selected, value, disabled, type, className,
  onChange, onSelect, ...props
}: ButtonGroupItemProps) {
  useRipple()
  const id = useId()
  const group = useContext(ButtonGroupContext)
  const isDisabled = disabled || group.disabled
  const item = {
    'data-slot': 'button-group-item',
    'data-m3-action': 'button-group-item',
    'data-variant': group.variant,
    'data-size': group.size,
    'data-orientation': group.orientation,
    'data-disabled': isDisabled ? '' : undefined,
    className: cn(className),
  }
  const content = asChild || as === 'template' ? children : <>
    {leading != null && <span data-slot="button-group-item-icon" aria-hidden="true">{leading}</span>}
    {children}
    {trailing != null && <span data-slot="button-group-item-icon" aria-hidden="true">{trailing}</span>}
  </>

  return group.type === 'none' ? (
    <Primitive {...props} {...item} as={as} asChild={asChild}
      value={value} type={type ?? 'button'} disabled={isDisabled} onChange={onChange} onSelect={onSelect}
      aria-pressed={props['aria-pressed'] ?? selected} data-selected={selected}>
      {content}
    </Primitive>
  ) : (
    <Toggle
      {...props}
      value={value ?? id}
      disabled={isDisabled}
      render={(bindings, state) => (
        <Primitive
          {...bindings}
          {...item}
          disabled={as === 'button' && !asChild && state.disabled ? true : bindings.disabled}
          as={as}
          asChild={asChild}
          data-state={state.pressed ? 'on' : 'off'}
          data-selected={state.pressed}
        >
          {content}
        </Primitive>
      )}
    />
  )
}
