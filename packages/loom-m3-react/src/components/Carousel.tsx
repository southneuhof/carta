import { chevronLeft, chevronRight } from '@southneuhof/loom-m3-core/icons'
import { Icon } from '../lib/CloseIcon'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useId, type ReactNode } from 'react'
import type { CarouselLayout } from '@southneuhof/loom-m3-core'
import { IconButton } from './IconButton'
import { bindCarouselNavigation } from '@southneuhof/loom-m3-core/dom/carousel'
import type { HTMLAttributes } from '../lib/attributes'
import { useBinding } from '../lib/useBinding'
export interface CarouselProps extends HTMLAttributes<
  'div',
  'layout' | 'ariaLabel' | 'previousLabel' | 'nextLabel' | 'children'
> {
  layout?: CarouselLayout
  ariaLabel?: string
  previousLabel?: string
  nextLabel?: string

  children?: ReactNode
}

export function Carousel({ children, ...props }: CarouselProps) {
  const reactId = useId()
  const binding = useBinding(bindCarouselNavigation)
  const {
    layout = 'multi-browse',
    ariaLabel = 'Carousel',
    previousLabel = 'Previous item',
    nextLabel = 'Next item',
    'aria-label': ariaLabelAttribute,
    ...attributes
  } = props
  const trackId = `m3-carousel-${reactId}`
  return (
    <div {...attributes} className={cn(attributes.className)} data-slot="carousel" data-layout={layout} ref={binding}>
      <div
        id={trackId}
        data-slot="carousel-track"
        className="m3-focus-ring"
        role="group"
        aria-roledescription="carousel"
        aria-label={ariaLabelAttribute ?? ariaLabel}
        tabIndex={0}
      >
        <div data-slot="carousel-scroll-content">
          <div data-slot="carousel-stage">{children}</div>
        </div>
      </div>
      <div data-slot="carousel-controls">
        <IconButton data-carousel-prev="" variant="tonal" ariaLabel={previousLabel} aria-controls={trackId}>
          <Icon icon={chevronLeft} width="24" height="24" aria-hidden="true" />
        </IconButton>
        <IconButton data-carousel-next="" variant="tonal" ariaLabel={nextLabel} aria-controls={trackId}>
          <Icon icon={chevronRight} width="24" height="24" aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  )
}
