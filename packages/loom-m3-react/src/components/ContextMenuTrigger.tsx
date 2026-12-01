import { useContext, useLayoutEffect, useState } from 'react'
import { bindContextMenuHold } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuContextTrigger as Root } from '@ui-sdk/react/menu'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { ContextMenuDelay } from './ContextMenu'
import { MenuContext } from './Menu'

export interface ContextMenuTriggerProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  disabled?: boolean
  tabindex?: number
}

export function ContextMenuTrigger({
  as, asChild, disabled = false, tabIndex, tabindex, children, className, dir, 'data-slot': slot, ...props
}: ContextMenuTriggerProps) {
  const context = useContext(MenuContext)
  const delay = useContext(ContextMenuDelay)
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const setTrigger = context?.setTrigger
  useLayoutEffect(() => {
    setTrigger?.(element)
    return () => setTrigger?.(null)
  }, [setTrigger, element])
  useLayoutEffect(() => {
    if (element && delay !== undefined) return bindContextMenuHold(element, () => delay, () => disabled)
  }, [element, delay, disabled])

  return <Root {...props} ref={setElement} disabled={disabled} dir={dir ?? context?.dir} className={cn(className)}
    tabIndex={tabIndex ?? tabindex ?? (disabled ? undefined : 0)} render={(bindings, state) => (
      <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'context-menu-trigger'}
        data-state={state.open ? 'open' : 'closed'}>{children}</Primitive>
    )} />
}
