import { useId, type ReactNode } from 'react'
import { check, close } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/react/switch'
import { ControlField } from '../lib/control-field'
import { Icon } from '../lib/CloseIcon'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'

export interface SwitchProps extends HTMLAttributes<'button', 'value' | 'onChange'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  showIcons?: boolean
  value?: string
  label?: ReactNode
  required?: boolean
  thumbOnIcon?: ReactNode
  thumbOffIcon?: ReactNode
}

export function Switch({
  thumbOnIcon, thumbOffIcon, checked, defaultChecked, onCheckedChange, label, children, showIcons, id,
  className, onKeyDown, ...props
}: SwitchProps) {
  useRipple()
  const uid = useId()
  const controlId = id ?? `switch-${uid}`
  return (
    <ControlField name="switch" id={controlId} label={children ?? label}>
      <SdkSwitch
        {...props}
        id={controlId}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        data-slot="switch"
        className={cn(className)}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (event.defaultPrevented || event.key !== 'Enter') return
          event.preventDefault()
          if (!event.repeat) event.currentTarget.click()
        }}
        render={(bindings, state) => <button {...bindings} data-state={state.checked ? 'checked' : 'unchecked'} />}
      >
        <SwitchThumb data-slot="switch-thumb" aria-hidden="true" data-icon={Boolean(showIcons || thumbOffIcon != null)}>
          <span data-slot="switch-thumb-shape" />
          {(showIcons || thumbOnIcon != null) && (
            <span data-slot="switch-thumb-on-icon">
              {thumbOnIcon ?? <Icon icon={check} data-slot="switch-check" glyphSlot="switch-check-glyph" width="16" height="16" />}
            </span>
          )}
          {(showIcons || thumbOffIcon != null) && (
            <span data-slot="switch-thumb-off-icon">
              {thumbOffIcon ?? <Icon icon={close} data-slot="switch-close" glyphSlot="switch-close-glyph" width="16" height="16" />}
            </span>
          )}
        </SwitchThumb>
      </SdkSwitch>
    </ControlField>
  )
}
