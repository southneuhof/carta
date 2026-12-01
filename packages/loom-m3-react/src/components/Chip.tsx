import { useContext, type MouseEvent, type ReactNode } from 'react'
import type { ChipVariant } from '@southneuhof/loom-m3-core'
import { resolveActionAttributes, resolveToggleAttributes } from '@southneuhof/loom-m3-core/contracts'
import { check } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { CloseIcon, Icon } from '../lib/CloseIcon'
import { useRipple } from '../lib/useRipple'
import { useValue } from '../lib/useValue'
import { ChipSelectionContext } from './ChipGroup'

export interface ChipProps extends HTMLAttributes<'button', 'value'> {
  variant?: ChipVariant
  value?: string
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void
  elevated?: boolean
  removable?: boolean
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void
  selectedIcon?: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  removeIcon?: ReactNode
}

export function Chip({
  variant = 'assist', value, selected, defaultSelected = false, onSelectedChange, elevated, removable, disabled,
  className, children, leading, trailing, selectedIcon, removeIcon, onClick, onRemove, ...props
}: ChipProps) {
  useRipple()
  const group = useContext(ChipSelectionContext)
  const [local, setSelected] = useValue(selected, defaultSelected, onSelectedChange)
  const groupSelection = value === undefined ? 'none' : group?.selection ?? 'none'
  const values = Array.isArray(group?.value) ? group.value : []
  const pressed = groupSelection === 'multiple' ? value !== undefined && values.includes(value)
    : groupSelection === 'single' ? group?.value === value : local
  const isDisabled = disabled || group?.disabled
  const toggleVariant = variant === 'filter' || variant === 'input'
  const selection = resolveToggleAttributes({
    nativeButton: false, selected: pressed,
    ariaPressed: toggleVariant || groupSelection !== 'none' ? pressed : undefined,
  })

  function click(event: MouseEvent<HTMLButtonElement>) {
    if (group && value !== undefined && groupSelection !== 'none') {
      group.setValue(groupSelection === 'multiple'
        ? pressed ? values.filter(item => item !== value) : [...values, value]
        : pressed ? undefined : value)
    } else if (toggleVariant) {
      setSelected(selection.nextSelected)
    }
    onClick?.(event)
  }

  const chip = (
    <button
      {...props}
      {...resolveActionAttributes({ disabled: isDisabled }).attributes}
      {...selection.attributes}
      value={value}
      data-slot="chip"
      data-variant={variant}
      data-elevated={elevated || undefined}
      data-state={pressed ? 'checked' : 'unchecked'}
      className={removable ? undefined : cn(className)}
      onClick={click}
    >
      {variant === 'filter' && pressed ? (
        <span data-slot="chip-selected-icon" aria-hidden="true">
          {selectedIcon ?? <Icon icon={check} data-slot="chip-check" glyphSlot="chip-check-glyph" width="18" height="18" />}
        </span>
      ) : leading != null && <span data-slot="chip-leading" aria-hidden="true">{leading}</span>}
      <span data-slot="chip-label">{children}</span>
      {trailing != null && <span data-slot="chip-trailing" aria-hidden="true">{trailing}</span>}
    </button>
  )

  return removable ? (
    <div data-slot="chip-field" className={cn(className)}>
      {chip}
      <button
        type="button"
        data-slot="chip-remove"
        aria-label="Remove"
        disabled={isDisabled}
        data-disabled={isDisabled || undefined}
        onClick={event => {
          event.stopPropagation()
          onRemove?.(event)
        }}
      >
        {removeIcon ?? <CloseIcon data-slot="chip-close" glyphSlot="chip-close-glyph" width="18" height="18" />}
      </button>
    </div>
  ) : chip
}
