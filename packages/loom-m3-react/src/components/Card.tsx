import type { ReactNode } from 'react'
import type { CardVariant } from '@southneuhof/loom-m3-core'
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { PolymorphicAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'

export interface CardProps extends PolymorphicAttributes<'a'>, PrimitiveOptions {
  variant?: CardVariant
  interactive?: boolean
  disabled?: boolean
  header?: ReactNode
  footer?: ReactNode
}

export function Card({
  header, children, footer, href, as, asChild, variant = 'filled', interactive, disabled, className, ...props
}: CardProps) {
  useRipple()
  const action = resolveActionAttributes({ as, defaultTag: 'div', href, disabled })
  const childHost = asChild || action.tag === 'template'
  return (
    <Primitive
      {...action.attributes}
      {...(childHost ? { type: undefined, disabled: undefined, 'aria-disabled': disabled || undefined } : {})}
      {...props}
      as={action.tag}
      asChild={asChild}
      disableLink={disabled}
      data-slot="card"
      data-variant={variant}
      data-interactive={interactive ? '' : undefined}
      className={cn(className)}
    >
      {childHost ? children : <>
        {header != null && <div data-slot="card-header">{header}</div>}
        {children}
        {footer != null && <div data-slot="card-footer">{footer}</div>}
      </>}
    </Primitive>
  )
}
