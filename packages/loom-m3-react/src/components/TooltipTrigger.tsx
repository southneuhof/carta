import { isValidElement, useContext, useEffect, useRef } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TooltipTrigger as Root } from '@ui-sdk/react/tooltip'
import { mergeProps } from '@ui-sdk/react/primitive'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { TooltipContext, type TooltipReference } from './Tooltip'

export interface TooltipTriggerProps extends HTMLAttributes<'button'>, PrimitiveOptions {
  reference?: TooltipReference
}

export function TooltipTrigger({ as = 'button', asChild, reference, className, children, 'data-slot': slot, ...props }: TooltipTriggerProps) {
  const context = useContext(TooltipContext)
  const setReference = context?.setReference
  const press = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    setReference?.(reference)
    return () => setReference?.(undefined)
  }, [setReference, reference])
  useEffect(() => () => clearTimeout(press.current), [])

  return <Root {...props} className={cn(className)} render={(bindings, state) => (
    <Primitive {...mergeProps(bindings, {
      onPointerDown() {
        clearTimeout(press.current)
        press.current = setTimeout(() => { press.current = undefined })
      },
      onPointerLeave: context?.leave,
      onFocus(event: React.FocusEvent) {
        if (press.current === undefined) context?.focus(event.nativeEvent)
      },
    })} as={as} asChild={asChild ?? isValidElement(children)} data-slot={slot ?? 'tooltip-trigger'}
      data-state={context?.state} aria-describedby={state.open ? bindings['aria-describedby'] : undefined}>
      {children}
    </Primitive>
  )} />
}
