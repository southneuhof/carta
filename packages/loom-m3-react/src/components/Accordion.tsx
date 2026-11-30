import { useRef, type KeyboardEvent, type KeyboardEventHandler, type ReactNode } from 'react'
import type { Orientation, SelectionMode } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isStringArray, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'

type AccordionValue = string | string[] | null

export interface AccordionProps extends HTMLAttributes<
  'div',
  'defaultValue' | 'modelValue' | 'onValueChange' | 'multiple' | 'collapsible' | 'disabled' | 'children' | 'onKeyDown'
> {
  defaultValue?: AccordionValue
  modelValue?: AccordionValue
  onValueChange?: WebValueChangeHandler<AccordionValue>
  onKeyDown?: KeyboardEventHandler<HTMLElement>
  type?: SelectionMode
  orientation?: Orientation
  multiple?: boolean
  collapsible?: boolean
  disabled?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/accordion')
}

function moveFocus(event: KeyboardEvent<HTMLElement>, orientation: Orientation) {
  const root = event.currentTarget
  const trigger = event.target
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
    !(trigger instanceof HTMLElement) || trigger.closest('[data-slot="accordion"]') !== root) return

  const triggers = [...root.querySelectorAll<HTMLElement>('[data-slot="accordion-trigger"]:not(:disabled, [data-disabled])')]
    .filter(item => item.closest('[data-slot="accordion"]') === root)
  const index = triggers.indexOf(trigger)
  if (index < 0) return

  const rtl = getComputedStyle(root).direction === 'rtl'
  const next = orientation === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
  const previous = orientation === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
  const offset = event.key === next ? 1 : event.key === previous ? -1 : 0
  const target = event.key === 'Home' ? triggers[0] : event.key === 'End' ? triggers.at(-1) :
    offset ? triggers[(index + offset + triggers.length) % triggers.length] : undefined
  if (!target) return

  event.preventDefault()
  target.focus()
}

export function Accordion({ children, ...props }: AccordionProps) {
  useWebParts(register)
  const {
    defaultValue, modelValue, onValueChange, type = 'single', multiple = type === 'multiple',
    orientation = 'vertical', collapsible, onKeyDown, ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  const selected = typeof modelValue === 'string' ? [modelValue] : modelValue === null ? [] : modelValue
  const initial = modelValue === undefined ? defaultValue : modelValue
  useWebValue(host, 'value', selected, (values, event) => {
    onValueChange?.(multiple ? values : values[0] ?? null, event)
  }, isStringArray)
  return (
    <ui-accordion
      {...attributes}
      ref={host}
      data-slot="accordion"
      data-orientation={orientation}
      default-value={Array.isArray(initial) ? initial.join(',') : initial}
      multiple={multiple}
      collapsible={collapsible?.toString()}
      onKeyDown={event => {
        onKeyDown?.(event)
        moveFocus(event, orientation)
      }}
    >
      {children}
    </ui-accordion>
  )
}
