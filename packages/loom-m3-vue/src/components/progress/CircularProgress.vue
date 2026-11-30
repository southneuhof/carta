<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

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
import { cn, progressMax, progressValue } from '@southneuhof/loom-m3-core'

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
    :class="cn(props.class)"
  >
    <circle
      data-slot="circular-progress-track"
      :cx="center"
      :cy="center"
      :r="radius"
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
    />
  </svg>
</template>
