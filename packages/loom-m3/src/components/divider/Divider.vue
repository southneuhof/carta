<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  inset?: 'none' | 'start' | 'end' | 'both'
  decorative?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { Separator } from 'reka-ui'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<DividerProps>(), { orientation: 'horizontal', inset: 'none', decorative: true })

const insets = {
  horizontal: { none: '', start: 'ms-4', end: 'me-4', both: 'mx-4' },
  vertical: { none: '', start: 'mt-4', end: 'mb-4', both: 'my-4' },
}
</script>

<template>
  <Separator
    :orientation="orientation"
    :decorative="decorative"
    data-slot="divider"
    :data-orientation="orientation"
    :data-inset="inset"
    :class="cn(
      'shrink-0 bg-outline-variant',
      orientation === 'horizontal' ? 'h-px w-full' : 'w-px self-stretch',
      insets[orientation][inset],
      props.class,
    )"
  />
</template>
