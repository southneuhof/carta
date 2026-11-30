import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface CarouselItemProps extends HTMLAttributes<'div', 'ariaLabel' | 'children' | 'label'> {
  ariaLabel?: string

  children?: ReactNode
  label?: ReactNode
}

export function CarouselItem({ children, label, ...props }: CarouselItemProps) {
  const { ariaLabel, 'aria-label': ariaLabelAttribute, ...attributes } = props
  const accessibleLabel = ariaLabelAttribute ?? ariaLabel
  return (
    <div
      {...attributes}
      data-slot="carousel-item"
      role={accessibleLabel ? 'group' : attributes.role}
      aria-roledescription={accessibleLabel ? 'slide' : undefined}
      aria-label={accessibleLabel}
    >
      <div data-slot="carousel-item-frame">
        <div data-slot="carousel-item-visual">{children}</div>
        {Boolean(label) && <div data-slot="carousel-item-label">{label}</div>}
      </div>
    </div>
  )
}
