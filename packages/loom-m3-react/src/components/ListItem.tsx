import type { ReactNode } from 'react'
import type { ListItemLines } from '@southneuhof/loom-m3-core'
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Primitive } from '../lib/Primitive'
import type { ActionAttributes } from '../lib/action-attributes'
import { useRipple } from '../lib/useRipple'

export interface ListItemProps extends Omit<ActionAttributes, 'value'> {
  lines?: ListItemLines
  variant?: 'standard' | 'segmented'
  interactive?: boolean
  selected?: boolean
  value?: string | number
  leading?: ReactNode
  overline?: ReactNode
  supporting?: ReactNode
  trailing?: ReactNode
}

export function ListItem({
  leading, overline, children, supporting, trailing, href, as, asChild, lines = 1, variant = 'standard',
  interactive, selected = false, disabled, className, type, ...props
}: ListItemProps) {
  useRipple()
  const action = resolveActionAttributes({ as, defaultTag: 'div', href, disabled, selected, type })
  const childHost = asChild || action.tag === 'template'
  return (
    <Primitive
      {...action.attributes}
      {...(childHost ? { type: undefined, disabled: undefined, 'aria-disabled': disabled || undefined } : {})}
      {...props}
      as={action.tag}
      asChild={asChild}
      disableLink={disabled}
      data-slot="list-item"
      data-lines={lines}
      data-variant={variant}
      data-interactive={interactive ? '' : undefined}
      className={cn(className)}
    >
      {childHost ? children : <>
        {leading != null && <span data-slot="list-item-leading">{leading}</span>}
        <div data-slot="list-item-content">
          {overline != null && <span data-slot="list-item-overline">{overline}</span>}
          <span data-slot="list-item-headline">{children}</span>
          {supporting != null && <span data-slot="list-item-supporting">{supporting}</span>}
        </div>
        {trailing != null && <span data-slot="list-item-trailing">{trailing}</span>}
      </>}
    </Primitive>
  )
}
