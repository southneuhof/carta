import type { ReactNode } from 'react'

type FieldName = 'checkbox' | 'radio-group' | 'switch'

export function ControlField({ name, id, label, children }: {
  name: FieldName
  id: string
  label?: ReactNode
  children: ReactNode
}) {
  if (label == null || label === '') return children

  return (
    <div data-slot={name + '-field'}>
      {children}
      <label htmlFor={id} data-slot={name + '-label'}>{label}</label>
    </div>
  )
}
