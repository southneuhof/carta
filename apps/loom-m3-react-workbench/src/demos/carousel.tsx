import type { CSSProperties } from 'react'
import { Carousel, CarouselItem, type CarouselLayout } from '@southneuhof/loom-m3-react'
import canyon from '../../../loom-m3-workbench/src/demos/media/carousel/canyon.webp'
import coast from '../../../loom-m3-workbench/src/demos/media/carousel/coast.webp'
import forest from '../../../loom-m3-workbench/src/demos/media/carousel/forest.webp'
import lake from '../../../loom-m3-workbench/src/demos/media/carousel/lake.webp'
import meadow from '../../../loom-m3-workbench/src/demos/media/carousel/meadow.webp'
import waterfall from '../../../loom-m3-workbench/src/demos/media/carousel/waterfall.webp'
import { cn } from '@southneuhof/loom-m3-core'
import './carousel.css'

const layouts = [
  {
    layout: 'multi-browse',
    label: 'Multi-browse',
    description: 'Large, medium, and small items change width as you scroll.',
  },
  { layout: 'uncontained', label: 'Uncontained', description: 'Equal-width items scroll past the edge.' },
  {
    layout: 'uncontained-multi-aspect',
    label: 'Uncontained multi-aspect ratio',
    description: 'Wide, square, and portrait photos share one height.',
  },
  { layout: 'hero', label: 'Hero', description: 'One large item appears with a preview of the next item.' },
  {
    layout: 'center-aligned-hero',
    label: 'Center-aligned hero',
    description: 'Scroll to center a large item between two previews.',
  },
  {
    layout: 'full-screen',
    label: 'Full-screen',
    description: 'Scroll vertically to snap between photos in a portrait viewport.',
  },
] satisfies { layout: CarouselLayout; label: string; description: string }[]

const trails = [
  {
    name: 'Alpine lake',
    image: lake,
    width: 512,
    height: 288,
    alt: 'Turquoise water below gray mountain peaks',
  },
  {
    name: 'Forest trail',
    image: forest,
    width: 288,
    height: 512,
    alt: 'Sunlight on a moss-covered boulder beside a path',
  },
  {
    name: 'Canyon rim',
    image: canyon,
    width: 512,
    height: 512,
    alt: 'Orange sandstone cliffs above a deep valley',
  },
  {
    name: 'Wildflower meadow',
    image: meadow,
    width: 384,
    height: 512,
    alt: 'Yellow wildflowers below a mountain ridge',
  },
  {
    name: 'Coastal path',
    image: coast,
    width: 512,
    height: 320,
    alt: 'White waves breaking along a rocky coast',
  },
  {
    name: 'Waterfall',
    image: waterfall,
    width: 384,
    height: 512,
    alt: 'Water falling between gray rocks and green ferns',
  },
]
const portraitTrails = trails.filter(({ width, height }) => height > width)

export default function CarouselDemo() {
  return (
    <div className="grid min-w-0 gap-6">
      <details>
        <summary className="m3-label-large m3-focus-ring trail-gallery-toggle">Show all trail photos</summary>
        <ul role="list" className="mt-3 grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trails.map(({ name, image, width, height, alt }) => (
            <li key={name}>
              <figure className="grid gap-1">
                <img
                  className="trail-gallery-image"
                  src={image}
                  alt={alt}
                  width={width}
                  height={height}
                  loading="lazy"
                />
                <figcaption className="m3-label-large">{name}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </details>
      {layouts.map(({ layout, label, description }) => (
        <section key={layout} className="grid min-w-0 gap-2">
          <div>
            <h4 className="m3-title-medium">{label}</h4>
            <p className="m3-body-medium text-on-surface-variant">{description}</p>
          </div>
          <Carousel
            layout={layout}
            aria-label={`${label} trail photos`}
            className={cn('trail-carousel', { 'trail-carousel-portrait': layout === 'full-screen' })}
          >
            {(layout === 'full-screen' ? portraitTrails : trails).map(
              ({ name, image, width, height, alt }) => {
                const itemStyle: CSSProperties & { '--m3-carousel-item-aspect-ratio': string } = {
                  '--m3-carousel-item-aspect-ratio': `${width} / ${height}`,
                }
                return (
                  <CarouselItem
                    key={name}
                    aria-label={name}
                    style={layout === 'uncontained-multi-aspect' ? itemStyle : undefined}
                    label={
                      <span className="m3-label-large" aria-hidden="true">
                        {name}
                      </span>
                    }
                  >
                    <img
                      src={image}
                      alt={alt}
                      width={width}
                      height={height}
                      loading="lazy"
                      draggable={false}
                    />
                  </CarouselItem>
                )
              },
            )}
          </Carousel>
        </section>
      ))}
    </div>
  )
}
