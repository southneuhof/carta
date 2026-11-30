<script setup lang="ts">
import { Carousel, CarouselItem, type CarouselLayout } from '@southneuhof/loom-m3-vue/components/carousel'
import canyon from './media/carousel/canyon.webp'
import coast from './media/carousel/coast.webp'
import forest from './media/carousel/forest.webp'
import lake from './media/carousel/lake.webp'
import meadow from './media/carousel/meadow.webp'
import waterfall from './media/carousel/waterfall.webp'

const layouts = [
  { layout: 'multi-browse', label: 'Multi-browse', description: 'Large, medium, and small items change width as you scroll.' },
  { layout: 'uncontained', label: 'Uncontained', description: 'Equal-width items scroll past the edge.' },
  { layout: 'uncontained-multi-aspect', label: 'Uncontained multi-aspect ratio', description: 'Wide, square, and portrait photos share one height.' },
  { layout: 'hero', label: 'Hero', description: 'One large item appears with a preview of the next item.' },
  { layout: 'center-aligned-hero', label: 'Center-aligned hero', description: 'Scroll to center a large item between two previews.' },
  { layout: 'full-screen', label: 'Full-screen', description: 'Scroll vertically to snap between photos in a portrait viewport.' },
] satisfies { layout: CarouselLayout; label: string; description: string }[]

const trails = [
  { name: 'Alpine lake', image: lake, width: 512, height: 288, alt: 'Turquoise water below gray mountain peaks' },
  { name: 'Forest trail', image: forest, width: 288, height: 512, alt: 'Sunlight on a moss-covered boulder beside a path' },
  { name: 'Canyon rim', image: canyon, width: 512, height: 512, alt: 'Orange sandstone cliffs above a deep valley' },
  { name: 'Wildflower meadow', image: meadow, width: 384, height: 512, alt: 'Yellow wildflowers below a mountain ridge' },
  { name: 'Coastal path', image: coast, width: 512, height: 320, alt: 'White waves breaking along a rocky coast' },
  { name: 'Waterfall', image: waterfall, width: 384, height: 512, alt: 'Water falling between gray rocks and green ferns' },
]
const portraitTrails = trails.filter(({ width, height }) => height > width)
</script>

<template>
  <div class="grid min-w-0 gap-6">
    <details>
      <summary class="m3-label-large m3-focus-ring trail-gallery-toggle">Show all trail photos</summary>
      <ul role="list" class="mt-3 grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="{ name, image, width, height, alt } in trails" :key="name">
          <figure class="grid gap-1">
            <img class="trail-gallery-image" :src="image" :alt="alt" :width="width" :height="height" loading="lazy">
            <figcaption class="m3-label-large">{{ name }}</figcaption>
          </figure>
        </li>
      </ul>
    </details>

    <section v-for="{ layout, label, description } in layouts" :key="layout" class="grid min-w-0 gap-2">
      <div>
        <h4 class="m3-title-medium">{{ label }}</h4>
        <p class="m3-body-medium text-on-surface-variant">{{ description }}</p>
      </div>
      <Carousel
        :layout="layout"
        :aria-label="`${label} trail photos`"
        class="trail-carousel"
        :class="{ 'trail-carousel-portrait': layout === 'full-screen' }"
      >
        <CarouselItem
          v-for="{ name, image, width, height, alt } in layout === 'full-screen' ? portraitTrails : trails"
          :key="name"
          :aria-label="name"
          :style="layout === 'uncontained-multi-aspect'
            ? { '--m3-carousel-item-aspect-ratio': `${width} / ${height}` }
            : undefined"
        >
          <img :src="image" :alt="alt" :width="width" :height="height" loading="lazy" draggable="false">
          <template #label><span class="m3-label-large" aria-hidden="true">{{ name }}</span></template>
        </CarouselItem>
      </Carousel>
    </section>
  </div>
</template>

<style scoped>
.trail-carousel {
  --m3-carousel-item-height: clamp(9rem, 22vw, 13rem);
}

.trail-carousel-portrait {
  --m3-carousel-full-screen-height: clamp(24rem, 74svh, 34rem);
  inline-size: min(100%, 21rem);
}

.trail-gallery-toggle {
  inline-size: fit-content;
  padding-block: .625rem;
  color: var(--md-sys-color-primary);
  cursor: pointer;
}

.trail-gallery-image {
  inline-size: 100%;
  block-size: auto;
  border-radius: var(--md-sys-shape-corner-large);
}
</style>
