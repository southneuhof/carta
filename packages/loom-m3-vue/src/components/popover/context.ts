import type { FloatingInteractionProps } from '../../lib/floating'
import type { InjectionKey, ShallowRef } from 'vue'

export type PopoverReference = { getBoundingClientRect: () => Pick<DOMRect, 'x' | 'y' | 'width' | 'height'> }

export const popoverContext: InjectionKey<{
  trigger: ShallowRef<HTMLElement | null>
  anchor: ShallowRef<PopoverReference | null>
  interaction: ShallowRef<FloatingInteractionProps | null>
}> = Symbol('popover')
