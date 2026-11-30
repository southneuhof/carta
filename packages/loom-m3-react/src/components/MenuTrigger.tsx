import { type ComponentProps, type ReactNode } from 'react'
import { Button } from './Button'
import { useWebParts } from '../lib/parts'
export type MenuTriggerProps = Omit<ComponentProps<typeof Button>, 'as' | 'href'> & {
  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/button')
}
export function MenuTrigger({ children, ...props }: MenuTriggerProps) {
  useWebParts(register)
  const { disabled, ...attributes } = props
  return (
    <ui-menu-trigger>
      <ui-button disabled={disabled}>
        <Button {...attributes} disabled={disabled}>
          {children}
        </Button>
      </ui-button>
    </ui-menu-trigger>
  )
}
