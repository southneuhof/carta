<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface CircularProgressProps {
  modelValue?: number | null
  max?: number
  size?: number
  strokeWidth?: number
  wavy?: boolean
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
const percent = computed(() => value.value === null ? 30 : value.value / maximum.value * 100)
</script>

<template>
  <svg
    role="progressbar"
    :aria-label="ariaLabel"
    :aria-valuenow="value ?? undefined"
    aria-valuemin="0"
    :aria-valuemax="maximum"
    data-slot="circular-progress"
    :data-wavy="wavy || undefined"
    :data-state="value === null ? 'indeterminate' : value === maximum ? 'complete' : 'loading'"
    :viewBox="`0 0 ${size} ${size}`"
    :width="size"
    :height="size"
    :stroke-width="strokeWidth"
    fill="none"
    :class="cn(props.class)"
    :style="wavy ? { '--m3-circular-progress-stroke': `${strokeWidth}px` } : undefined"
  >
    <svg v-if="wavy" data-slot="circular-progress-wave-ring" viewBox="0 0 44 44" aria-hidden="true">
      <circle
        v-if="percent < 94"
        data-slot="circular-progress-track"
        pathLength="100"
        :stroke-dasharray="percent ? `${94 - percent} 100` : undefined"
        :stroke-dashoffset="percent ? -(percent + 3) : undefined"
        vector-effect="non-scaling-stroke"
      />
      <path
        v-if="percent > 0"
        data-slot="circular-progress-indicator"
        pathLength="100"
        :stroke-dasharray="`${percent} 100`"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <template v-else>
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
        :stroke-dashoffset="value === null ? 0 : 100 - percent"
        stroke-linecap="round"
      />
    </template>
  </svg>
</template>
