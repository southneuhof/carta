import { useEffect } from 'react'
import type { HTMLAttributes as ReactHTMLAttributes, Ref } from 'react'
export type { HTMLAttributes, PolymorphicAttributes, Style } from './attributes'
export { useRipple } from './useRipple'

type WebPartName =
  | 'loom-docked-search'
  | 'loom-combobox-behavior'
  | 'loom-date-picker'
  | 'loom-menu-viewport'
  | 'loom-sdk-slots'
  | 'loom-sheet-content'
  | 'loom-time-picker'
  | 'loom-time-picker-dialog'
  | 'ui-accordion'
  | 'ui-accordion-header'
  | 'ui-accordion-item'
  | 'ui-accordion-panel'
  | 'ui-accordion-trigger'
  | 'ui-button'
  | 'ui-calendar'
  | 'ui-calendar-day'
  | 'ui-calendar-grid'
  | 'ui-calendar-heading'
  | 'ui-calendar-next'
  | 'ui-calendar-previous'
  | 'ui-calendar-weekday'
  | 'ui-calendar-weekdays'
  | 'ui-calendar-weeks'
  | 'ui-combobox'
  | 'ui-combobox-clear'
  | 'ui-combobox-content'
  | 'ui-combobox-empty'
  | 'ui-combobox-group'
  | 'ui-combobox-group-label'
  | 'ui-combobox-input'
  | 'ui-combobox-item'
  | 'ui-combobox-item-indicator'
  | 'ui-combobox-list'
  | 'ui-combobox-separator'
  | 'ui-combobox-trigger'
  | 'ui-dialog'
  | 'ui-dialog-backdrop'
  | 'ui-dialog-close'
  | 'ui-dialog-content'
  | 'ui-dialog-description'
  | 'ui-dialog-title'
  | 'ui-dialog-trigger'
  | 'ui-menu'
  | 'ui-menu-checkbox-item'
  | 'ui-menu-content'
  | 'ui-menu-context-trigger'
  | 'ui-menu-group'
  | 'ui-menu-group-label'
  | 'ui-menu-item'
  | 'ui-menu-item-indicator'
  | 'ui-menu-radio-group'
  | 'ui-menu-radio-item'
  | 'ui-menu-separator'
  | 'ui-menu-sub'
  | 'ui-menu-sub-content'
  | 'ui-menu-sub-trigger'
  | 'ui-menu-trigger'
  | 'ui-popover'
  | 'ui-popover-anchor'
  | 'ui-popover-close'
  | 'ui-popover-content'
  | 'ui-popover-trigger'
  | 'ui-select'
  | 'ui-select-content'
  | 'ui-select-group'
  | 'ui-select-group-label'
  | 'ui-select-item'
  | 'ui-select-item-indicator'
  | 'ui-select-item-text'
  | 'ui-select-trigger'
  | 'ui-select-value'
  | 'ui-tabs'
  | 'ui-tabs-indicator'
  | 'ui-tabs-list'
  | 'ui-tabs-panel'
  | 'ui-tabs-tab'
  | 'ui-tabs-tab-icon'
  | 'ui-tooltip'
  | 'ui-tooltip-content'
  | 'ui-tooltip-trigger'

type WebParts = Record<
  WebPartName,
  ReactHTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement>; [attribute: string]: unknown }
>

declare module 'react' {
  interface ButtonHTMLAttributes<T> {
    commandfor?: string
    command?: string
  }

  namespace JSX {
    interface IntrinsicElements extends WebParts {}
  }
}

export function useWebParts(register: () => Promise<unknown>) {
  useEffect(() => { void register() }, [register])
}
