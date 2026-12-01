<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface CarouselItemProps {
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = defineProps<CarouselItemProps>()
defineSlots<{ default?: () => unknown; label?: () => unknown }>()
</script>

<template>
  <div
    data-slot="carousel-item"
    :class="cn(props.class)"
    :role="ariaLabel ? 'group' : undefined"
    :aria-roledescription="ariaLabel ? 'slide' : undefined"
    :aria-label="ariaLabel"
  >
    <div data-slot="carousel-item-frame">
      <div data-slot="carousel-item-visual">
        <slot />
      </div>
      <div v-if="$slots.label" data-slot="carousel-item-label">
        <slot name="label" />
      </div>
    </div>
  </div>
</template>
