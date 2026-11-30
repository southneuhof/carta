import { type ComponentProps, type ReactNode } from 'react'
import { Button } from './Button'
import { useWebParts } from '../lib/parts'
export type DialogCloseProps = Omit<ComponentProps<typeof Button>, 'as' | 'href'> & {
  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/button')
}
export function DialogClose({ children, ...props }: DialogCloseProps) {
  useWebParts(register)
  const { disabled, variant = 'text', ...attributes } = props
  return (
    <ui-dialog-close>
      <ui-button disabled={disabled}>
        <Button {...attributes} disabled={disabled} variant={variant}>
          {children}
        </Button>
      </ui-button>
    </ui-dialog-close>
  )
}
