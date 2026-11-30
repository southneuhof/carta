import { type ComponentProps, type ReactNode } from 'react'
import { Button } from './Button'
import { useWebParts } from '../lib/parts'
export type PopoverTriggerProps = Omit<ComponentProps<typeof Button>, 'as' | 'href'> & {
  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/button')
}
export function PopoverTrigger({ children, ...props }: PopoverTriggerProps) {
  useWebParts(register)
  const { disabled, ...attributes } = props
  return (
    <ui-popover-trigger>
      <ui-button disabled={disabled}>
        <Button {...attributes} disabled={disabled}>
          {children}
        </Button>
      </ui-button>
    </ui-popover-trigger>
  )
}
