<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface NavigationBarProps {
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<NavigationBarProps>(), { ariaLabel: 'Primary navigation' })
</script>

<template>
  <nav
    data-slot="navigation-bar"
    :aria-label="ariaLabel"
    :class="cn('flex h-20 w-full items-center justify-around border-t border-outline-variant bg-surface-container px-2 text-on-surface', props.class)"
  >
    <slot />
  </nav>
</template>
