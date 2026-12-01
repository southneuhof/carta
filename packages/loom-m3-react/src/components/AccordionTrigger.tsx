import { useContext, type ReactNode } from 'react'
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { AccordionHeader, AccordionTrigger as Root } from '@ui-sdk/react/accordion'
import { Icon } from '../lib/CloseIcon'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { AccordionContext } from './Accordion'

export interface AccordionTriggerProps extends HTMLAttributes<'button', 'value'>, Pick<PrimitiveOptions, 'as'> {
  heading?: 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  leading?: ReactNode
  icon?: ReactNode
}

export function AccordionTrigger({ leading, children, icon, heading = 'h3', as = 'button', className, ...props }: AccordionTriggerProps) {
  useRipple()
  const orientation = useContext(AccordionContext)?.orientation
  const button = as === 'button' || typeof as !== 'string'
  return (
    <AccordionHeader data-slot="accordion-header" render={bindings => <Primitive {...bindings} as={heading} />}>
      <Root {...props} data-slot="accordion-trigger" className={cn(className)} render={(bindings, state) => (
        <Primitive {...bindings} as={as} type={button ? bindings.type : undefined} disabled={button && state.disabled || undefined}
          tabIndex={state.disabled && !button ? -1 : bindings.tabIndex} data-orientation={orientation} data-state={state.open ? 'open' : 'closed'}>
          {leading != null && <span data-slot="accordion-trigger-leading" aria-hidden="true">{leading}</span>}
          <span data-slot="accordion-trigger-label">{children}</span>
          <span data-slot="accordion-trigger-icon" aria-hidden="true">{icon ?? <Icon icon={chevronDown} width="24" height="24" />}</span>
        </Primitive>
      )} />
    </AccordionHeader>
  )
}
