import { createContext, useState, type ReactNode } from 'react'
import { Select as Root, type SelectProps as SdkProps } from '@ui-sdk/react/select'
import { useOptionSelectionGroup, type OptionListeners } from '../lib/option-selection'
import { useValue } from '../lib/useValue'

type SelectValue = string | string[] | null

export interface SelectProps extends Pick<SdkProps<string, boolean>, 'multiple' | 'disabled' | 'name' | 'required' |
  'open' | 'defaultOpen' | 'defaultQuery' | 'query' | 'onQueryChange'> {
  modelValue?: SelectValue
  defaultValue?: SelectValue
  onValueChange?: (value: SelectValue) => void
  onOpenChange?: (open: boolean) => void
  children?: ReactNode | ((scope: { modelValue: SelectValue; open: boolean }) => ReactNode)
}

export const SelectItems = createContext<OptionListeners<string> | null>(null)
export const SelectTriggerContext = createContext<{
  trigger: HTMLElement | null
  setTrigger: (trigger: HTMLElement | null) => void
} | null>(null)

export function Select({ modelValue, defaultValue = null, open, defaultOpen = false, onValueChange, onOpenChange, children, ...props }: SelectProps) {
  const [trigger, setTrigger] = useState<HTMLElement | null>(null)
  const [value, setValue] = useValue(modelValue, defaultValue, onValueChange)
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const selection = useOptionSelectionGroup<string>()

  return (
    <SelectItems.Provider value={selection.listeners}>
      <SelectTriggerContext.Provider value={{ trigger, setTrigger }}>
        <Root<string, boolean> {...props} value={value} open={shown} presentation="popover" onValueChange={(next, details) => {
          if (details.reason === 'item-press' && !selection.select(value, next, details.event)) details.cancel()
          else if (next !== null) setValue(next)
        }} onOpenChange={(next, details) => {
          if (!next && details.reason === 'item-press' &&
            (selection.wasPrevented(details.event) || (!props.multiple && !selection.select(value, value, details.event)))) details.cancel()
          else setOpen(next)
        }}>
          {typeof children === 'function' ? children({ modelValue: value, open: shown }) : children}
        </Root>
      </SelectTriggerContext.Provider>
    </SelectItems.Provider>
  )
}
