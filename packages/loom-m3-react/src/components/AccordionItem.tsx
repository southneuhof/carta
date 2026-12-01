import { useContext, type ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { AccordionItem as Root } from '@ui-sdk/react/accordion'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { AccordionContext, AccordionItemUnmount } from './Accordion'

export interface AccordionItemProps extends HTMLAttributes<'div', 'children'>, PrimitiveOptions {
  value?: string
  disabled?: boolean
  unmountOnHide?: boolean
  children?: ReactNode | ((scope: { open: boolean }) => ReactNode)
}

export function AccordionItem({ as, asChild, unmountOnHide, className, children, ...props }: AccordionItemProps) {
  const context = useContext(AccordionContext)
  return (
    <AccordionItemUnmount.Provider value={unmountOnHide ?? context?.unmountOnHide ?? true}>
      <Root {...props} data-slot="accordion-item" className={cn(className)} render={(bindings, state) => (
        <Primitive {...bindings} as={as} asChild={asChild} data-orientation={context?.orientation} data-state={state.open ? 'open' : 'closed'}>
          {typeof children === 'function' ? children({ open: state.open }) : children}
        </Primitive>
      )} />
    </AccordionItemUnmount.Provider>
  )
}
