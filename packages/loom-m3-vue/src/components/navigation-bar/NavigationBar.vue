<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface NavigationBarProps {
  itemLayout?: 'vertical' | 'horizontal-medium'
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = withDefaults(defineProps<NavigationBarProps>(), { ariaLabel: 'Primary navigation', itemLayout: 'vertical' })
</script>

<template>
  <nav data-slot="navigation-bar" :data-item-layout="itemLayout" :aria-label="ariaLabel" :class="cn(props.class)">
    <slot />
  </nav>
</template>
