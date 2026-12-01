import { useCallback, useEffect } from 'react'
import type { ComponentPropsWithoutRef, CSSProperties, DOMAttributes, HTMLAttributes as ReactHTMLAttributes, JSX, Ref } from 'react'
import { installRipple } from '@southneuhof/loom-m3-core/dom/ripple.ts'

type DataValue = string | number | boolean | undefined
type DataAttributes = { [name: `data-${string}`]: DataValue }

export type HTMLAttributes<Tag extends keyof JSX.IntrinsicElements, Replaced extends PropertyKey = never> =
  Omit<ComponentPropsWithoutRef<Tag>, Replaced> & DataAttributes

export type PolymorphicAttributes<Tag extends keyof JSX.IntrinsicElements, Replaced extends PropertyKey = never> =
  Omit<HTMLAttributes<Tag, Replaced>, keyof DOMAttributes<HTMLElement>> & DOMAttributes<HTMLElement>

export type Style = CSSProperties & { [name: `--${string}`]: string | number | undefined }

type WebPartName =
  | 'ui-toolbar'
  | 'ui-toolbar-button'
  | 'loom-docked-search'
  | 'loom-button-group'
  | 'loom-combobox-behavior'
  | 'loom-date-picker'
  | 'loom-fab-menu'
  | 'loom-menu-viewport'
  | 'loom-removable-chip'
  | 'loom-sdk-slots'
  | 'loom-sheet-content'
  | 'loom-slider-display'
  | 'loom-snackbar'
  | 'loom-text-field-counter'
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
  | 'ui-checkbox'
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
  | 'ui-radio'
  | 'ui-radio-group'
  | 'ui-select'
  | 'ui-select-content'
  | 'ui-select-group'
  | 'ui-select-group-label'
  | 'ui-select-item'
  | 'ui-select-item-indicator'
  | 'ui-select-item-text'
  | 'ui-select-trigger'
  | 'ui-select-value'
  | 'ui-slider'
  | 'ui-slider-control'
  | 'ui-slider-indicator'
  | 'ui-slider-thumb'
  | 'ui-slider-track'
  | 'ui-switch'
  | 'ui-switch-thumb'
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

export function useRipple() {
  useEffect(() => { installRipple(document) }, [])
}

export function useBinding<T extends Element>(bind: (element: T) => void | (() => void)) {
  return useCallback((element: T | null) => {
    if (element) return bind(element)
  }, [bind])
}
