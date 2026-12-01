import { useContext, useId, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Radio } from '@ui-sdk/react/radio'
import { ControlField } from '../lib/control-field'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { RadioGroupContext } from './RadioGroup'

export interface RadioGroupItemProps extends HTMLAttributes<'button', 'value' | 'onSelect'> {
  value: string
  label?: ReactNode
  error?: boolean
}

export function RadioGroupItem({
  error, label, children, id, disabled, className, onKeyDown, 'aria-invalid': ariaInvalid, ...props
}: RadioGroupItemProps) {
  useRipple()
  const uid = useId()
  const controlId = id ?? `radio-${uid}`
  const group = useContext(RadioGroupContext)

  function keydown(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const { key, currentTarget, altKey, ctrlKey, metaKey, shiftKey } = event
    const perpendicular = group.orientation === 'horizontal'
      ? key === 'ArrowUp' || key === 'ArrowDown'
      : key === 'ArrowLeft' || key === 'ArrowRight'
    if (perpendicular || key === 'Enter') {
      event.preventDefault()
      return
    }
    if (altKey || ctrlKey || metaKey || shiftKey) return

    const first = key === 'Home' || key === 'PageUp'
    if (!first && key !== 'End' && key !== 'PageDown') return
    const root = currentTarget.closest('[role="radiogroup"]')
    if (!root) return

    event.preventDefault()
    const radios = Array.from(root.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled):not([aria-disabled="true"])'))
      .filter(radio => radio.closest('[role="radiogroup"]') === root)
    const target = first ? radios[0] : radios.at(-1)
    target?.focus()
  }

  return (
    <ControlField name="radio-group" id={controlId} label={children ?? label}>
      <Radio
        {...props}
        id={controlId}
        disabled={disabled || group.disabled}
        data-invalid={error || undefined}
        aria-invalid={error || ariaInvalid}
        className={cn(className)}
        onKeyDown={keydown}
        render={(bindings, state) => <button {...bindings} data-slot="radio-group-item" data-state={state.checked ? 'checked' : 'unchecked'} />}
      >
        <span data-slot="radio-group-ring" aria-hidden="true">
          <span data-slot="radio-group-indicator" />
        </span>
      </Radio>
    </ControlField>
  )
}
