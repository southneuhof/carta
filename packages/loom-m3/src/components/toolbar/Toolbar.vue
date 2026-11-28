<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface ToolbarProps {
  variant?: 'docked' | 'floating'
  color?: 'standard' | 'vibrant'
  orientation?: 'horizontal' | 'vertical'
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ToolbarRoot } from 'reka-ui'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<ToolbarProps>(), {
  variant: 'floating',
  color: 'standard',
  orientation: 'horizontal',
})
</script>

<template>
  <ToolbarRoot
    :orientation="orientation"
    data-slot="toolbar"
    :data-variant="variant"
    :data-color="color"
    :class="cn(
      variant === 'floating'
        ? 'inline-flex items-center gap-1 rounded-[32px] p-2 shadow-elevation-3'
        : 'flex w-full min-h-16 items-center justify-between gap-2 border-t border-outline-variant px-4 py-2',
      orientation === 'vertical' && 'flex-col',
      color === 'vibrant' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-on-surface',
      props.class,
    )"
  >
    <slot />
  </ToolbarRoot>
</template>
