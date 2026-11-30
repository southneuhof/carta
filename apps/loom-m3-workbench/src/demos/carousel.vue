<script setup lang="ts">
import { Carousel, CarouselItem, type CarouselLayout } from '@southneuhof/loom-m3-vue/components/carousel'

const layouts: { layout: CarouselLayout; label: string }[] = [
  { layout: 'multi-browse', label: 'Multi-browse' },
  { layout: 'uncontained', label: 'Uncontained' },
  { layout: 'hero', label: 'Hero' },
  { layout: 'center-aligned-hero', label: 'Center-aligned hero' },
  { layout: 'full-screen', label: 'Full-screen' },
]

const trails = [
  { name: 'Lakeside', scene: 'lake' },
  { name: 'Pine forest', scene: 'forest' },
  { name: 'North ridge', scene: 'ridge' },
  { name: 'Meadow', scene: 'meadow' },
]
</script>

<template>
  <div class="grid min-w-0 gap-5">
    <section v-for="{ layout, label } in layouts" :key="layout" class="grid min-w-0 gap-2">
      <h4 class="m3-label-large">{{ label }}</h4>
      <Carousel :layout="layout" :ariaLabel="`${label} trail collection`">
        <CarouselItem v-for="{ name, scene } in trails" :key="name">
          <figure class="trail-scene" :class="scene">
            <figcaption class="m3-label-large">{{ name }}</figcaption>
          </figure>
        </CarouselItem>
      </Carousel>
    </section>
  </div>
</template>

<style scoped>
.trail-scene {
  --sky: var(--md-sys-color-secondary-container);
  --crest: var(--md-sys-color-primary);
  --slope: var(--md-sys-color-tertiary-container);
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: end;
  min-block-size: clamp(9rem, 20vw, 13rem);
  padding: 12px;
  overflow: hidden;
  border-radius: inherit;
  background: radial-gradient(circle at 73% 25%, var(--md-sys-color-surface) 0 8%, transparent 8.5%), var(--sky);
}

.trail-scene::before,
.trail-scene::after {
  position: absolute;
  z-index: -1;
  inset: 18% -1px 0;
  background: var(--crest);
  clip-path: polygon(0 65%, 19% 44%, 29% 55%, 52% 12%, 71% 59%, 90% 34%, 100% 45%, 100% 100%, 0 100%);
  content: "";
}

.trail-scene::after {
  inset-block-start: 52%;
  background: var(--slope);
  clip-path: polygon(0 40%, 23% 9%, 53% 60%, 76% 18%, 100% 42%, 100% 100%, 0 100%);
}

.forest {
  --sky: var(--md-sys-color-tertiary-container);
  --crest: var(--md-sys-color-tertiary);
  --slope: var(--md-sys-color-primary-container);
}

.ridge {
  --sky: var(--md-sys-color-primary-container);
  --crest: var(--md-sys-color-secondary);
  --slope: var(--md-sys-color-secondary-container);
}

.meadow {
  --sky: var(--md-sys-color-surface-container-highest);
  --crest: var(--md-sys-color-tertiary);
  --slope: var(--md-sys-color-secondary-container);
}

.trail-scene figcaption {
  padding: 6px 10px;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-surface);
  color: var(--md-sys-color-on-surface);
}
</style>
