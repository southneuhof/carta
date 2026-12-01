import { useContext } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { AccordionPanel as Root } from '@ui-sdk/react/accordion'
import { mergeProps } from '@ui-sdk/react/primitive'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { AccordionContext, AccordionItemUnmount } from './Accordion'

export interface AccordionContentProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  forceMount?: boolean
  onContentFound?: () => void
}

export function AccordionContent({ forceMount, as, asChild, className, children, onContentFound, ...props }: AccordionContentProps) {
  const orientation = useContext(AccordionContext)?.orientation
  const unmount = useContext(AccordionItemUnmount)
  return <Root {...props} keepMounted hiddenUntilFound={!forceMount && !unmount} className={cn(className)}
    render={(bindings, state) => {
      const show = forceMount || state.open || bindings.hidden === undefined || !unmount
      const part = mergeProps(bindings, {
        ref(element: HTMLElement | null) {
          if (!element) return
          if (!forceMount && state.open && element.hasAttribute('data-starting-style')) {
            element.style.setProperty('--accordion-panel-height', `${element.scrollHeight}px`)
          }
          if (asChild) element.style.setProperty('--m3-accordion-initial-height', '0px')
          if (onContentFound) {
            element.addEventListener('beforematch', onContentFound)
            return () => element.removeEventListener('beforematch', onContentFound)
          }
        },
      })
      return <Primitive {...part} hidden={forceMount ? undefined : bindings.hidden} as={as} asChild={asChild && show}
        role="region" data-slot="accordion-content" data-orientation={orientation}
        data-force-mount={forceMount ? '' : undefined} data-state={state.open ? 'open' : 'closed'}>{show && children}</Primitive>
    }} />
}
