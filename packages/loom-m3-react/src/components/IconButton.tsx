import { resolveToggleAttributes } from '@southneuhof/loom-m3-core/contracts'
import { ActionControl } from '../lib/ActionControl'
import { useValue } from '../lib/useValue'
import { type ReactNode } from 'react'
import type {
  ActionShape,
  ActionSize,
  ActionTone,
  IconButtonVariant,
  IconButtonWidth,
} from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
export interface IconButtonProps extends ActionAttributes {
  variant?: IconButtonVariant
  size?: ActionSize
  shape?: ActionShape
  tone?: ActionTone
  width?: IconButtonWidth
  toggle?: boolean
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void
  selectedIcon?: ReactNode
  ariaLabel?: string

  children?: ReactNode
}

export function IconButton({
  children, selectedIcon, variant = 'standard', size = 'sm', shape = 'round', tone = 'default', width = 'default',
  toggle, selected, defaultSelected = false, onSelectedChange, onClick, ariaLabel,
  'aria-label': ariaLabelAttribute, 'aria-pressed': ariaPressed, ...props
}: IconButtonProps) {
  const [pressed, setPressed] = useValue(selected, defaultSelected, onSelectedChange)
  const selection = resolveToggleAttributes({ toggle, selected: toggle ? pressed : undefined, ariaPressed })
  return (
    <ActionControl
      {...props}
      slotName="icon-button"
      tone={tone}
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-width={width}
      data-selected={selection.attributes['data-selected']}
      aria-pressed={selection.attributes['aria-pressed']}
      aria-label={ariaLabelAttribute ?? ariaLabel}
      onClick={event => {
        if (toggle) setPressed(selection.nextSelected)
        onClick?.(event)
      }}
    >
      {props.asChild || props.as === 'template' ? (toggle && pressed ? selectedIcon ?? children : children)
        : toggle && selectedIcon != null ? <>
          <span data-slot="icon-button-icon" data-action-default="" aria-hidden="true">{children}</span>
          <span data-slot="icon-button-icon" data-action-selected="" aria-hidden="true">{selectedIcon}</span>
        </>
        : <span data-slot="icon-button-icon" aria-hidden="true">{children}</span>}
    </ActionControl>
  )
}
