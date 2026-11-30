import { type ReactNode } from 'react'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface TooltipTriggerProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/button')
}
export function TooltipTrigger({ children, ...props }: TooltipTriggerProps) {
  useWebParts(register)
  const { ...attributes } = props
  return (
    <ui-tooltip-trigger {...attributes}>
      <ui-button>{children}</ui-button>
    </ui-tooltip-trigger>
  )
}
