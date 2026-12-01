import type { ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuItem as Root, type MenuItemProps as SdkProps } from '@ui-sdk/react/menu'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'

export interface MenuItemProps extends HTMLAttributes<'div', 'onSelect'>, PrimitiveOptions, SdkProps {
  textValue?: string
  leading?: ReactNode
  trailing?: ReactNode
}

export function MenuItem({
  as, asChild, leading, children, trailing, disabled, className, textValue, label,
  'data-slot': slot = 'menu-item', ...props
}: MenuItemProps) {
  useRipple()
  const body = asChild || as === 'template' ? children : <>
    {leading != null && <span data-slot={slot + '-leading'} aria-hidden="true">{leading}</span>}
    {children}
    {trailing != null && <span data-slot={slot + '-trailing'}>{trailing}</span>}
  </>
  const classNames = cn(className)
  if (disabled) {
    const { onSelect: _select, value: _value, closeOnSelect: _close, destructive: _destructive, shortcut: _shortcut, ...attrs } = props
    return <Primitive role="menuitem" {...attrs} as={as} asChild={asChild} data-slot={slot} className={classNames}
      aria-disabled="true" data-disabled="" tabIndex={-1} onClickCapture={(event: React.MouseEvent) => {
        event.preventDefault()
        event.stopPropagation()
      }}>{body}</Primitive>
  }
  return <Root {...props} label={textValue ?? label} className={classNames} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot}>{body}</Primitive>
  )} />
}
