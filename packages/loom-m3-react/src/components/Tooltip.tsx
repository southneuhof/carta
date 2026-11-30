import { useContext, type ReactNode } from 'react'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { TooltipDelay } from './TooltipProvider'
export interface TooltipProps extends HTMLAttributes<'div', 'delay' | 'closeDelay' | 'children'> {
  delay?: number
  closeDelay?: number

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/tooltip')
}
export function Tooltip({ children, ...props }: TooltipProps) {
  useWebParts(register)
  const { closeDelay, delay, ...attributes } = props
  const inheritedDelay = useContext(TooltipDelay)
  return (
    <ui-tooltip {...attributes} data-slot="tooltip" delay={delay ?? inheritedDelay} close-delay={closeDelay}>
      {children}
    </ui-tooltip>
  )
}
