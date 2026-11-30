import { type ComponentProps, type ReactNode } from 'react'
import { Button } from './Button'
import { useWebParts } from '../lib/parts'
export type DialogTriggerProps = Omit<ComponentProps<typeof Button>, 'as' | 'href'> & {
  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/button')
}
export function DialogTrigger({ children, ...props }: DialogTriggerProps) {
  useWebParts(register)
  const { disabled, ...attributes } = props
  return (
    <ui-dialog-trigger>
      <ui-button disabled={disabled}>
        <Button {...attributes} disabled={disabled}>
          {children}
        </Button>
      </ui-button>
    </ui-dialog-trigger>
  )
}
