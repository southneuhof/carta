import { useContext, useId, type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectTrigger as Root } from '@ui-sdk/react/select'
import { Icon } from '../lib/CloseIcon'
import type { HTMLAttributes } from '../lib/attributes'
import { SelectTriggerContext } from './Select'
import { SelectValue } from './SelectParts'

export interface SelectTriggerProps extends HTMLAttributes<'button', 'value' | 'defaultValue' | 'onChange'> {
  variant?: FieldVariant
  label?: string
  placeholder?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  trailingIcon?: ReactNode
}

export function SelectTrigger({
  variant = 'outlined', label, placeholder, supportingText, errorText, error, trailingIcon, children,
  id, className, 'aria-invalid': ariaInvalid, 'aria-describedby': ariaDescribedBy, ...props
}: SelectTriggerProps) {
  const uid = useId()
  const triggerId = id ?? uid
  const labelId = `select-${uid}-label`
  const supportingId = `select-${uid}-supporting`
  const field = resolveFieldState({ supportingText, errorText, error, ariaInvalid, ariaDescribedBy, supportingId, placeholder })
  const setTrigger = useContext(SelectTriggerContext)?.setTrigger

  return (
    <div data-slot="select-field" data-variant={variant} data-floated={field.floated || undefined} data-invalid={field.invalid || undefined}>
      <div data-slot="select-trigger-container">
        {variant === 'outlined'
          ? <fieldset data-slot="select-outline" aria-hidden="true"><legend data-slot="select-notch">{label}</legend></fieldset>
          : <span data-slot="select-indicator" aria-hidden="true" />}
        {label && <label id={labelId} htmlFor={triggerId} data-slot="select-label-field">{label}</label>}
        <Root {...props} id={triggerId} ref={setTrigger} className={cn(className)}
          aria-labelledby={props['aria-labelledby'] ?? (props['aria-label'] || !label ? undefined : labelId)}
          aria-describedby={field.describedBy} aria-invalid={field.ariaInvalid} data-slot="select-trigger"
          render={bindings => <button {...bindings} aria-invalid={field.ariaInvalid} />}>
          {children ?? <SelectValue placeholder={placeholder} />}
          <span data-slot="select-trigger-icon" aria-hidden="true">
            {trailingIcon ?? <Icon icon={chevronDown} data-slot="select-chevron" glyphSlot="select-chevron-glyph" width="24" height="24" />}
          </span>
        </Root>
      </div>
      {field.supporting && <div id={supportingId} data-slot="select-supporting">{field.supporting}</div>}
    </div>
  )
}
