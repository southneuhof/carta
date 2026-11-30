import { isBoolean, useWebValue } from '../lib/use-web-value'
import { useRef } from 'react'
import { ControlField } from '../lib/control-field'
import { type ReactNode } from 'react'
import './Switch.css'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
export interface SwitchProps extends HTMLAttributes<
  'div',
  'checked' | 'showIcons' | 'name' | 'value' | 'disabled' | 'required' | 'thumbOnIcon' | 'thumbOffIcon'
> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  showIcons?: boolean
  name?: string
  value?: string
  disabled?: boolean
  label?: ReactNode
  required?: boolean

  thumbOnIcon?: ReactNode
  thumbOffIcon?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/switch')
}
export function Switch({ thumbOnIcon, thumbOffIcon, ...props }: SwitchProps) {
  useRipple()
  useWebParts(register)
  const { checked, defaultChecked, onCheckedChange, label, showIcons, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  const initial = checked ?? defaultChecked
  useWebValue(host, 'checked', checked, onCheckedChange, isBoolean)
  const control = (
    <ui-switch
      {...attributes}
      data-slot="switch"
      ref={host}
      default-checked={initial?.toString()}
      aria-checked={initial ? 'true' : 'false'}
      role="switch"
      data-loom-switch=""
    >
      <ui-switch-thumb
        data-slot="switch-thumb"
        aria-hidden="true"
        data-icon={String(Boolean(showIcons || Boolean(thumbOffIcon)))}
        data-loom-switch=""
      >
        <span data-slot="switch-thumb-shape" data-loom-switch="" />
        {(showIcons || Boolean(thumbOnIcon)) && (
          <span data-slot="switch-thumb-on-icon" data-loom-switch="">
            {thumbOnIcon ?? (
              <>
                <svg
                  data-slot="switch-check"
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  data-loom-switch=""
                >
                  <path d="m5 12 4 4 10-10" data-loom-switch="" />
                </svg>
              </>
            )}
          </span>
        )}
        {(showIcons || Boolean(thumbOffIcon)) && (
          <span data-slot="switch-thumb-off-icon" data-loom-switch="">
            {thumbOffIcon ?? (
              <>
                <svg
                  data-slot="switch-close"
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  data-loom-switch=""
                >
                  <path d="m6 6 12 12M18 6 6 18" data-loom-switch="" />
                </svg>
              </>
            )}
          </span>
        )}
      </ui-switch-thumb>
    </ui-switch>
  )
  return <ControlField name='switch' label={label} control={control} />
}
