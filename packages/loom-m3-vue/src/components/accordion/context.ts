import type { Orientation } from '@southneuhof/loom-m3-core'
import type { InjectionKey } from 'vue'

export const accordionContext: InjectionKey<{
  orientation: () => Orientation
  unmountOnHide: () => boolean
}> = Symbol('Accordion')

export const accordionItemUnmount: InjectionKey<() => boolean> = Symbol('AccordionItem')
