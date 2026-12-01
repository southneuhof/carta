import { type ReactNode } from 'react'
import type { FabColor, FabSize } from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
import { ActionControl } from '../lib/ActionControl'
export interface FabProps extends ActionAttributes {
  size?: FabSize
  color?: FabColor
  lowered?: boolean
  extended?: boolean
  ariaLabel?: string

  icon?: ReactNode
  children?: ReactNode
  label?: ReactNode
}

export function Fab({
  icon, children, label, size = 'md', color = 'primary', lowered, extended = label != null,
  ariaLabel, 'aria-label': ariaLabelAttribute, ...props
}: FabProps) {
  return (
    <ActionControl
      {...props}
      slotName="fab"
      aria-label={ariaLabelAttribute ?? ariaLabel}
      data-size={size}
      data-color={color}
      data-lowered={lowered || undefined}
      data-extended={extended || undefined}
    >
      {props.asChild || props.as === 'template' ? children : <>{icon}{children}{extended && label}</>}
    </ActionControl>
  )
}
