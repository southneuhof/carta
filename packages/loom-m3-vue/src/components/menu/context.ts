import type { FloatingInteractionProps } from '../../lib/floating'
import type { InjectionKey, ShallowRef } from 'vue'

export interface MenuInteraction extends FloatingInteractionProps {
  loop?: boolean
}

export const menuContext: InjectionKey<{
  trigger: ShallowRef<HTMLElement | null>
  interaction: ShallowRef<MenuInteraction | null>
  direction: () => 'ltr' | 'rtl' | undefined
}> = Symbol('menu')

export const menuGroupContext: InjectionKey<boolean> = Symbol('menu-group')

export type MenuRadioValue = string | number | bigint | object | null

export const menuRadioContext: InjectionKey<{
  value: () => MenuRadioValue
  select: (value: MenuRadioValue) => void
}> = Symbol('menu-radio')
