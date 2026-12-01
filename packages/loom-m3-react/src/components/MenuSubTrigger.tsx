import { useContext, type ReactNode } from 'react'
import { submenuChevron } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuSubTrigger as Root } from '@ui-sdk/react/menu'
import { Icon } from '../lib/CloseIcon'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { MenuContext } from './Menu'

export interface MenuSubTriggerProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  disabled?: boolean
  leading?: ReactNode
  trailing?: ReactNode
  trailingIcon?: ReactNode
  textValue?: string
}

export function MenuSubTrigger({
  as, asChild, leading, trailing, trailingIcon, children, className, 'data-slot': slot = 'menu-sub-trigger', textValue, ...props
}: MenuSubTriggerProps) {
  useRipple()
  const setTrigger = useContext(MenuContext)?.setTrigger
  return <Root {...props} aria-label={props['aria-label'] ?? textValue} ref={setTrigger} className={cn(className)} render={(bindings, state) => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot} data-m3-action={slot} data-state={state.open ? 'open' : 'closed'}>
      {asChild || as === 'template' ? children : <>
        {leading != null && <span data-slot={slot + '-leading'} aria-hidden="true">{leading}</span>}
        {children}
        {trailing != null && <span data-slot={slot + '-trailing'}>{trailing}</span>}
        <span data-slot={slot + '-icon'} aria-hidden="true">{trailingIcon ?? <Icon icon={submenuChevron} width="24" height="24" />}</span>
      </>}
    </Primitive>
  )} />
}
