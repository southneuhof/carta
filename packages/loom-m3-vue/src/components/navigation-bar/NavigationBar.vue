<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface NavigationBarProps {
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'

const props = withDefaults(defineProps<NavigationBarProps>(), { ariaLabel: 'Primary navigation' })
</script>

<template>
  <nav data-slot="navigation-bar" :aria-label="ariaLabel" :class="cn(props.class)">
    <slot />
  </nav>
</template>
