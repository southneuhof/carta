<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface NavigationRailProps {
  align?: 'top' | 'center'
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { provide } from 'vue'
import { cn } from '../../lib/cn'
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
    :data-expanded="expanded"
    :aria-label="ariaLabel"
    :class="cn(
      'flex flex-col gap-4 border-e border-outline-variant bg-surface py-4 text-on-surface transition-[width] duration-(--md-sys-motion-spring-default-spatial-duration) ease-m3-default-spatial',
      expanded ? 'w-60' : 'w-24',
      props.class,
    )"
  >
    <div v-if="$slots.header" data-slot="navigation-rail-header" class="flex flex-col items-center gap-2">
      <slot name="header" />
    </div>
    <div data-slot="navigation-rail-items" :class="cn('flex flex-1 flex-col gap-1', align === 'center' && 'justify-center')">
      <slot />
    </div>
    <div v-if="$slots.footer" data-slot="navigation-rail-footer" class="flex flex-col items-center gap-2">
      <slot name="footer" />
    </div>
  </nav>
</template>
