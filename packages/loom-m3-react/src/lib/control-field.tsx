import { cloneElement, useId, type ReactElement, type ReactNode } from 'react'

type FieldName = 'checkbox' | 'radio-group' | 'switch'

interface ControlAttributes {
  id?: string
  'aria-labelledby'?: string
}

export function ControlField({ name, label, control }: {
  name: FieldName
  label?: ReactNode
  control: ReactElement<ControlAttributes>
}) {
  const generatedId = useId()
  if (label == null) return control
  const id = control.props.id ?? generatedId
  const labelId = id + '-label'

  return (
    <div data-slot={name + '-field'}>
      {cloneElement(control, { id, 'aria-labelledby': control.props['aria-labelledby'] ?? labelId })}
      <label
        id={labelId}
        htmlFor={id}
        data-slot={name + '-label'}
        onClick={event => {
          event.preventDefault()
          const input = event.currentTarget.ownerDocument.getElementById(id)
          if (!input || input.matches(':disabled,[disabled],[aria-disabled="true"]')) return
          input.focus()
          input.click()
        }}
      >
        {label}
      </label>
    </div>
  )
}
