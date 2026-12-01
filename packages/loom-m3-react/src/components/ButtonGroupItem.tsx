import { useId } from 'react'
import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface ButtonGroupItemProps extends HTMLAttributes<
  'button',
  'selected' | 'leading' | 'children' | 'trailing'
> {
  selected?: boolean

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}

export function ButtonGroupItem({ leading, children, trailing, ...props }: ButtonGroupItemProps) {
  useRipple()
  const { selected, value, disabled, type = 'button', 'aria-pressed': ariaPressed, ...attributes } = props
  const reactId = useId()
  return (
    <button
      {...attributes}
      type={type}
      disabled={disabled}
      value={value}
      aria-pressed={ariaPressed ?? selected}
      data-slot="button-group-item"
      data-m3-action="button-group-item"
      data-selection-value={value === undefined ? reactId : undefined}
      data-disabled={disabled ? '' : undefined}
      data-selected={selected === undefined ? undefined : String(selected)}
    >
      {Boolean(leading) && (
        <span data-slot="button-group-item-icon" aria-hidden="true">
          {leading}
        </span>
      )}
      {children}
      {Boolean(trailing) && (
        <span data-slot="button-group-item-icon" aria-hidden="true">
          {trailing}
        </span>
      )}
    </button>
  )
}
