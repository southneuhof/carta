import { useId, type ReactNode } from 'react'
import type { CarouselLayout } from '@southneuhof/loom-m3-core'
import { IconButton } from './IconButton'
import { bindCarouselNavigation } from '@southneuhof/loom-m3-core/dom/carousel.ts'
import { type HTMLAttributes, useBinding } from '../lib/parts'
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
    <div {...attributes} data-slot="carousel" data-layout={layout} ref={binding}>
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
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m15 6-6 6 6 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </IconButton>
        <IconButton data-carousel-next="" variant="tonal" ariaLabel={nextLabel} aria-controls={trackId}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </IconButton>
      </div>
    </div>
  )
}
