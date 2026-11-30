import type { InjectionKey } from 'vue'
import type { ActionSize, ButtonGroupType, ButtonGroupVariant, Orientation } from '@southneuhof/loom-m3-core'

export interface ButtonGroupContext {
  readonly variant: ButtonGroupVariant
  readonly size: ActionSize
  readonly type: ButtonGroupType
  readonly orientation: Orientation
  readonly disabled: boolean
}

export const buttonGroupContext: InjectionKey<ButtonGroupContext> = Symbol('ButtonGroup')
