<script lang="ts">
import type { ClassValue, NavigationRailAlignment } from '@southneuhof/loom-m3-core'

export interface NavigationRailProps {
  align?: NavigationRailAlignment
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { provide } from 'vue'
import { navigationRailContext } from './context'

const props = withDefaults(defineProps<NavigationRailProps>(), {
  align: 'top',
  ariaLabel: 'Primary navigation',
})
const expanded = defineModel<boolean>('expanded', { default: false })
provide(navigationRailContext, expanded)
</script>

<template>
  <nav
    data-slot="navigation-rail"
    :data-align="align"
    :data-expanded="expanded"
    :aria-label="ariaLabel"
    :class="cn(props.class)"
  >
    <div v-if="$slots.header" data-slot="navigation-rail-header">
      <slot name="header" />
    </div>
    <div data-slot="navigation-rail-items">
      <slot />
    </div>
    <div v-if="$slots.footer" data-slot="navigation-rail-footer">
      <slot name="footer" />
    </div>
  </nav>
</template>
