import type { InjectionKey } from 'vue'
import type { ActionSize } from '../../lib/action-classes'

export interface ButtonGroupContext {
  readonly variant: 'standard' | 'connected'
  readonly size: ActionSize
  readonly type: 'single' | 'multiple' | 'none'
  readonly orientation: 'horizontal' | 'vertical'
  readonly disabled: boolean
}

export const buttonGroupContext: InjectionKey<ButtonGroupContext> = Symbol('ButtonGroup')
