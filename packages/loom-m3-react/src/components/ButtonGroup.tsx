import { createContext } from 'react'
import type { ActionSize, ButtonGroupType, ButtonGroupVariant, Orientation } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ToggleGroup } from '@ui-sdk/react/toggle'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useValue } from '../lib/useValue'

type Selection = string | string[] | undefined

export interface ButtonGroupProps extends HTMLAttributes<'div', 'defaultValue'>, PrimitiveOptions {
  variant?: ButtonGroupVariant
  size?: ActionSize
  orientation?: Orientation
  type?: ButtonGroupType
  modelValue?: Selection | null
  defaultValue?: Selection
  onValueChange?: (value: Selection) => void
  disabled?: boolean
}

export const ButtonGroupContext = createContext<{
  variant: ButtonGroupVariant
  size: ActionSize
  type: ButtonGroupType
  orientation: Orientation
  disabled?: boolean
}>({ variant: 'standard', size: 'sm', type: 'none', orientation: 'horizontal' })

export function ButtonGroup({
  variant = 'standard', size = 'sm', orientation = 'horizontal', type = 'single', modelValue, defaultValue,
  onValueChange, disabled, className, as, asChild, ...props
}: ButtonGroupProps) {
  const [value, setValue] = useValue(modelValue, defaultValue, next => onValueChange?.(next ?? undefined))
  const selected = Array.isArray(value) ? value : value == null ? [] : [value]
  const group = {
    'data-slot': 'button-group',
    'data-variant': variant,
    'data-size': size,
    'data-orientation': orientation,
    'data-disabled': disabled ? '' : undefined,
    className: cn(className),
  }

  function update(values: string[]) {
    setValue(type === 'single' ? values[0] : [
      ...selected.filter(item => values.includes(item)),
      ...values.filter(item => !selected.includes(item)),
    ])
  }

  return (
    <ButtonGroupContext.Provider value={{ variant, size, type, orientation, disabled }}>
      {type === 'none' ? (
        <Primitive {...props} {...group} role="group" as={as} asChild={asChild} />
      ) : (
        <ToggleGroup
          {...props}
          key={type}
          value={selected}
          onValueChange={update}
          multiple={type === 'multiple'}
          orientation={orientation}
          disabled={disabled}
          render={bindings => <Primitive {...bindings} {...group} as={as} asChild={asChild} />}
        />
      )}
    </ButtonGroupContext.Provider>
  )
}
