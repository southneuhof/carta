import { createContext, type ReactNode } from 'react'
import type { Orientation, SelectionMode } from '@southneuhof/loom-m3-core'
import { handleAccordionKeydown } from '@southneuhof/loom-m3-core/dom/accordion-keyboard'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Accordion as Root } from '@ui-sdk/react/accordion'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

type AccordionValue = string | string[] | null

export const AccordionContext = createContext<{ orientation: Orientation; unmountOnHide: boolean } | null>(null)
export const AccordionItemUnmount = createContext(true)

export interface AccordionProps extends HTMLAttributes<'div', 'defaultValue' | 'children' | 'dir'>, PrimitiveOptions {
  defaultValue?: AccordionValue
  modelValue?: AccordionValue
  onValueChange?: (value: AccordionValue) => void
  type?: SelectionMode
  orientation?: Orientation
  multiple?: boolean
  collapsible?: boolean
  disabled?: boolean
  dir?: 'ltr' | 'rtl'
  unmountOnHide?: boolean
  children?: ReactNode | ((scope: { modelValue: AccordionValue }) => ReactNode)
}

function values(value: AccordionValue | undefined) {
  return typeof value === 'string' ? [value] : value ?? []
}

export function Accordion({
  defaultValue, modelValue, onValueChange, type = 'single', multiple = type === 'multiple', orientation = 'vertical',
  collapsible = true, disabled = false, unmountOnHide = true, dir, as, asChild, onKeyDown, className, children, ...props
}: AccordionProps) {
  const fromValues = (items: string[]) => multiple ? items : items[0] ?? null
  return (
    <AccordionContext.Provider value={{ orientation, unmountOnHide }}>
      <Root {...props} value={modelValue === undefined ? undefined : values(modelValue)} defaultValue={values(defaultValue)}
        onValueChange={items => onValueChange?.(fromValues(items))} multiple={multiple} collapsible={collapsible} disabled={disabled} dir={dir} data-slot="accordion"
        data-orientation={orientation} className={cn(className)} onKeyDown={event => {
          onKeyDown?.(event)
          handleAccordionKeydown(event.nativeEvent, event.currentTarget, { orientation, dir })
        }} render={(bindings, state) => (
          <Primitive {...bindings} as={as} asChild={asChild}>
            {typeof children === 'function' ? children({ modelValue: fromValues(state.value) }) : children}
          </Primitive>
        )} />
    </AccordionContext.Provider>
  )
}
