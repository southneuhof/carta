import { createContext } from 'react'
import type { Orientation } from '@southneuhof/loom-m3-core/types'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { RadioGroup as SdkRadioGroup, type RadioGroupOptions } from '@ui-sdk/react/radio'
import type { HTMLAttributes } from '../lib/attributes'

export interface RadioGroupProps extends HTMLAttributes<'div', 'defaultValue' | 'onChange' | 'onSelect'> {
  defaultValue?: string
  modelValue?: string | null
  onValueChange?: RadioGroupOptions['onValueChange']
  name?: string
  disabled?: boolean
  required?: boolean
  orientation?: Orientation
  loop?: boolean
}

export const RadioGroupContext = createContext<{ orientation: Orientation; disabled?: boolean }>({ orientation: 'vertical' })

export function RadioGroup({
  defaultValue, modelValue, onValueChange, orientation = 'vertical', disabled, className, ...props
}: RadioGroupProps) {
  return (
    <RadioGroupContext.Provider value={{ orientation, disabled }}>
      <SdkRadioGroup
        {...props}
        defaultValue={defaultValue}
        value={modelValue}
        onValueChange={onValueChange}
        disabled={disabled}
        aria-orientation={orientation}
        data-orientation={orientation}
        data-slot="radio-group"
        className={cn(className)}
      />
    </RadioGroupContext.Provider>
  )
}
