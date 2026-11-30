import { createContext, useState, type ReactNode } from 'react'
import type { ChipSelection } from '@southneuhof/loom-m3-core'
import type { HTMLAttributes } from '../lib/parts'

type Selection = string | string[] | undefined

export interface ChipGroupProps extends HTMLAttributes<'div'> {
  selection?: ChipSelection
  modelValue?: Selection
  defaultValue?: Selection
  onValueChange?: (value: Selection) => void
}

export const ChipSelectionContext = createContext<{
  has(value: string): boolean
  toggle(value: string): void
} | null>(null)

export function ChipGroup({
  selection = 'none', modelValue, defaultValue, onValueChange, children, ...attributes
}: ChipGroupProps) {
  const [current, setCurrent] = useState(defaultValue)
  const value = modelValue ?? current
  const values = Array.isArray(value) ? value : value === undefined ? [] : [value]
  const state = selection === 'none' ? null : {
    has: (item: string) => values.includes(item),
    toggle(item: string) {
      const selected = values.includes(item)
      const next = selection === 'single'
        ? selected ? undefined : item
        : selected ? values.filter(value => value !== item) : [...values, item]
      setCurrent(next)
      onValueChange?.(next)
    },
  }

  return (
    <div role="group" {...attributes} data-slot="chip-group" data-selection={selection}>
      <ChipSelectionContext.Provider value={state}>{children}</ChipSelectionContext.Provider>
    </div>
  )
}
