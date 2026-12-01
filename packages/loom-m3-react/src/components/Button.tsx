import { resolveToggleAttributes } from '@southneuhof/loom-m3-core/contracts'
import { ActionControl } from '../lib/ActionControl'
import { useValue } from '../lib/useValue'
import { type ReactNode } from 'react'
import type { ActionShape, ActionSize, ActionTone, ButtonVariant } from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
export interface ButtonProps extends ActionAttributes {
  variant?: ButtonVariant
  size?: ActionSize
  shape?: ActionShape
  tone?: ActionTone
  toggle?: boolean
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}

export function Button({
  leading, children, trailing, variant = 'filled', size = 'sm', shape = 'round', tone = 'default',
  toggle, selected, defaultSelected = false, onSelectedChange, onClick, 'aria-pressed': ariaPressed, ...props
}: ButtonProps) {
  const [pressed, setPressed] = useValue(selected, defaultSelected, onSelectedChange)
  const selection = resolveToggleAttributes({ toggle, selected: toggle ? pressed : undefined, ariaPressed })
  return (
    <ActionControl
      {...props}
      slotName="button"
      tone={tone}
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-selected={selection.attributes['data-selected']}
      aria-pressed={selection.attributes['aria-pressed']}
      onClick={event => {
        if (toggle) setPressed(selection.nextSelected)
        onClick?.(event)
      }}
    >
      {props.asChild || props.as === 'template' ? children : <>
        {leading != null && <span data-slot="button-icon" aria-hidden="true">{leading}</span>}
        {children}
        {trailing != null && <span data-slot="button-icon" aria-hidden="true">{trailing}</span>}
      </>}
    </ActionControl>
  )
}
