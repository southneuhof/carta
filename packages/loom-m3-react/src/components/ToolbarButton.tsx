import type { ComponentProps } from 'react'
import { Button } from './Button'

export interface ToolbarButtonProps extends ComponentProps<typeof Button> {
  asChild?: boolean
}

export function ToolbarButton({ asChild, children, disabled, ...props }: ToolbarButtonProps) {
  return (
    <ui-toolbar-button disabled={disabled}>
      {asChild ? children : <Button {...props} disabled={disabled}>{children}</Button>}
    </ui-toolbar-button>
  )
}
