import { useId, type ReactNode } from 'react'
import { check, checkboxCheckMask, checkboxDash, checkboxDashMask, type SvgIcon } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Checkbox as SdkCheckbox, CheckboxIndicator, type CheckedState } from '@ui-sdk/react/checkbox'
import { ControlField } from '../lib/control-field'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'

export interface CheckboxProps extends HTMLAttributes<'button', 'value' | 'onChange' | 'defaultChecked'> {
  checked?: CheckedState
  defaultChecked?: CheckedState
  onCheckedChange?: (value: CheckedState) => void
  value?: string
  label?: ReactNode
  indicator?: ReactNode
  error?: boolean
  required?: boolean
}

function CheckboxGlyph({ name, id, icon, stroke }: {
  name: string
  id: string
  icon: SvgIcon
  stroke: Omit<typeof checkboxCheckMask, 'stroke-linejoin'> & Partial<Pick<typeof checkboxCheckMask, 'stroke-linejoin'>>
}) {
  const { 'stroke-width': strokeWidth, 'stroke-linecap': strokeLinecap,
    'stroke-dasharray': strokeDasharray, 'stroke-linejoin': strokeLinejoin, ...path } = stroke
  return (
    <svg {...icon.svg} data-slot={name}>
      <mask id={id} data-slot={name + '-mask'}>
        <path {...path} strokeWidth={strokeWidth} strokeLinecap={strokeLinecap} strokeDasharray={strokeDasharray}
          strokeLinejoin={strokeLinejoin} data-slot={name + '-stroke'} />
      </mask>
      <path {...icon.path} data-slot={name + '-glyph'} mask={`url(#${id})`} />
    </svg>
  )
}

export function Checkbox({
  checked, defaultChecked, onCheckedChange, label, children, indicator, error, id, className, onKeyDown,
  'aria-invalid': ariaInvalid, ...props
}: CheckboxProps) {
  useRipple()
  const uid = useId()
  const controlId = id ?? `checkbox-${uid}`
  return (
    <ControlField name="checkbox" id={controlId} label={children ?? label}>
      <SdkCheckbox
        {...props}
        id={controlId}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        data-slot="checkbox"
        data-invalid={error || undefined}
        aria-invalid={error || ariaInvalid}
        className={cn(className)}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (event.key === 'Enter') event.preventDefault()
        }}
        render={(bindings, state) => (
          <button {...bindings} data-state={state.indeterminate ? 'indeterminate' : state.checked ? 'checked' : 'unchecked'} />
        )}
      >
        <span data-slot="checkbox-box" aria-hidden="true">
          <CheckboxIndicator keepMounted data-slot="checkbox-indicator">
            {indicator ?? <>
              <CheckboxGlyph name="checkbox-check" id={`checkbox-${uid}-check`} icon={check} stroke={checkboxCheckMask} />
              <CheckboxGlyph name="checkbox-dash" id={`checkbox-${uid}-dash`} icon={checkboxDash} stroke={checkboxDashMask} />
            </>}
          </CheckboxIndicator>
        </span>
      </SdkCheckbox>
    </ControlField>
  )
}
