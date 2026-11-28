<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface CircularProgressProps {
  modelValue?: number | null
  max?: number
  size?: number
  strokeWidth?: number
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '../../lib/cn'
import { progressMax, progressValue } from './value'

const props = withDefaults(defineProps<CircularProgressProps>(), {
  modelValue: null,
  max: 100,
  size: 48,
  strokeWidth: 4,
  ariaLabel: 'Progress',
})
const maximum = computed(() => progressMax(props.max))
const value = computed(() => progressValue(props.modelValue, maximum.value))
const center = computed(() => props.size / 2)
const radius = computed(() => Math.max(0, (props.size - props.strokeWidth) / 2))
</script>

<template>
  <svg
    role="progressbar"
    :aria-label="ariaLabel"
    :aria-valuenow="value ?? undefined"
    aria-valuemin="0"
    :aria-valuemax="maximum"
    data-slot="circular-progress"
    :data-state="value === null ? 'indeterminate' : value === maximum ? 'complete' : 'loading'"
    :viewBox="`0 0 ${size} ${size}`"
    :width="size"
    :height="size"
    :stroke-width="strokeWidth"
    fill="none"
    :class="cn('inline-block shrink-0', props.class)"
  >
    <circle
      data-slot="circular-progress-track"
      :cx="center"
      :cy="center"
      :r="radius"
      class="stroke-secondary-container"
    />
    <circle
      v-if="value !== 0"
      data-slot="circular-progress-indicator"
      :cx="center"
      :cy="center"
      :r="radius"
      pathLength="100"
      :stroke-dasharray="value === null ? '30 70' : 100"
      :stroke-dashoffset="value === null ? 0 : 100 - value / maximum * 100"
      stroke-linecap="round"
      class="origin-center -rotate-90 stroke-primary"
    />
  </svg>
</template>

<style scoped>
[data-state='indeterminate'] [data-slot='circular-progress-indicator'] {
  animation: circular-spin 1.2s linear infinite;
}

@keyframes circular-spin {
  to { transform: rotate(1turn); }
}

@media (prefers-reduced-motion: reduce) {
  [data-state='indeterminate'] [data-slot='circular-progress-indicator'] { animation: none; }
}
</style>
