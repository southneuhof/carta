import type { InjectionKey, Ref } from 'vue'
import type { TooltipProviderProps } from './TooltipProvider.vue'

export interface TooltipReference {
  getBoundingClientRect: () => DOMRect | DOMRectReadOnly
  contextElement?: Element
}

export const tooltipProvider: InjectionKey<{
  props: TooltipProviderProps
  skipDelay: () => boolean
  setOpen: (tooltip: symbol, open: boolean) => void
}> = Symbol('loom-m3-tooltip-provider')

export const tooltipContext: InjectionKey<{
  reference: Ref<TooltipReference | undefined>
  state: Readonly<Ref<'closed' | 'delayed-open' | 'instant-open'>>
  leave: () => void
  focus: (event: FocusEvent) => void
}> = Symbol('loom-m3-tooltip')
