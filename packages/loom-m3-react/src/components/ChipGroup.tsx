import { createContext } from 'react'
import type { ChipSelection } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { useValue } from '../lib/useValue'

type Selection = string | string[] | undefined

export interface ChipGroupProps extends HTMLAttributes<'div', 'defaultValue'> {
  selection?: ChipSelection
  disabled?: boolean
  modelValue?: Selection
  defaultValue?: Selection
  onValueChange?: (value: Selection) => void
}

export const ChipSelectionContext = createContext<{
  selection: ChipSelection
  disabled?: boolean
  value: Selection
  setValue: (value: Selection) => void
} | null>(null)

export function ChipGroup({
  selection = 'none', disabled, modelValue, defaultValue, onValueChange, children, className, ...props
}: ChipGroupProps) {
  const [value, setValue] = useValue(modelValue, defaultValue, onValueChange)
  return (
    <div {...props} role="group" data-slot="chip-group" aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined} className={cn(className)}>
      <ChipSelectionContext.Provider value={{ selection, disabled, value, setValue }}>
        {children}
      </ChipSelectionContext.Provider>
    </div>
  )
}
