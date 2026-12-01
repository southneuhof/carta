<script lang="ts">
import type { CarouselLayout, ClassValue } from '@southneuhof/loom-m3-core'

export interface CarouselProps {
  layout?: CarouselLayout
  ariaLabel?: string
  previousLabel?: string
  nextLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { chevronLeft, chevronRight } from '@southneuhof/loom-m3-core/icons'
import { bindCarouselNavigation } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useId, useTemplateRef, watch } from 'vue'
import IconButton from '../icon-button/IconButton.vue'

const props = withDefaults(defineProps<CarouselProps>(), {
  layout: 'multi-browse',
  ariaLabel: 'Carousel',
  previousLabel: 'Previous item',
  nextLabel: 'Next item',
})
const root = useTemplateRef<HTMLElement>('root')
const trackId = useId()
watch(root, (element, _, cleanup) => {
  if (element) cleanup(bindCarouselNavigation(element))
}, { flush: 'post' })

defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <div ref="root" data-slot="carousel" :data-layout="layout" :class="cn(props.class)">
    <div
      :id="trackId"
      data-slot="carousel-track"
      class="m3-focus-ring"
      role="group"
      aria-roledescription="carousel"
      :aria-label="ariaLabel"
      tabindex="0"
    >
      <div data-slot="carousel-scroll-content">
        <div data-slot="carousel-stage"><slot /></div>
      </div>
    </div>
    <div data-slot="carousel-controls">
      <IconButton data-carousel-prev variant="tonal" :ariaLabel="previousLabel" v-bind="{ 'aria-controls': trackId }">
        <svg v-bind="chevronLeft.svg" width="24" height="24" aria-hidden="true">
          <path v-bind="chevronLeft.path" />
        </svg>
      </IconButton>
      <IconButton data-carousel-next variant="tonal" :ariaLabel="nextLabel" v-bind="{ 'aria-controls': trackId }">
        <svg v-bind="chevronRight.svg" width="24" height="24" aria-hidden="true">
          <path v-bind="chevronRight.path" />
        </svg>
      </IconButton>
    </div>
  </div>
</template>
