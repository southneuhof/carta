import { useContext, useLayoutEffect, useState } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { PopoverClose as Close } from '@ui-sdk/react/popover'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import type { FloatingReference } from '../lib/floating'
import { PopoverContext } from './Popover'

export interface PopoverAnchorProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  reference?: FloatingReference
}

export function PopoverAnchor({ reference, as, asChild, className, ...props }: PopoverAnchorProps) {
  const setAnchor = useContext(PopoverContext)?.setAnchor
  const [element, setElement] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setAnchor?.(reference ?? element)
    return () => setAnchor?.(null)
  }, [setAnchor, reference, element])
  return <Primitive {...props} ref={setElement} as={as} asChild={asChild} data-slot="popover-anchor" className={cn(className)} />
}

export type PopoverCloseProps = HTMLAttributes<'button'> & PrimitiveOptions

export function PopoverClose({ as = 'button', asChild, children, className, 'data-slot': slot, ...props }: PopoverCloseProps) {
  return <Close {...props} className={cn(className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'popover-close'}>{children}</Primitive>
  )} />
}
