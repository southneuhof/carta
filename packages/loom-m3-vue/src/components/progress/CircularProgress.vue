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
import { computed, useTemplateRef, watchPostEffect } from 'vue'
import { bindCircularProgress, circularProgress, circularWave } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = withDefaults(defineProps<CircularProgressProps>(), {
  modelValue: null,
  max: 100,
  size: 48,
  strokeWidth: 4,
  ariaLabel: 'Progress',
})
const geometry = computed(() => circularProgress(props.modelValue, props.max, props.size, props.strokeWidth))
const root = useTemplateRef<SVGSVGElement>('root')
const wave = computed(() => props.wavy ? circularWave(props.size, props.strokeWidth)(geometry.value.percent) : undefined)

watchPostEffect(cleanup => {
  if (props.wavy && root.value) cleanup(bindCircularProgress(root.value))
})
</script>

<template>
  <svg
    ref="root"
    role="progressbar"
    :aria-label="ariaLabel"
    :aria-valuenow="geometry.value ?? undefined"
    aria-valuemin="0"
    :aria-valuemax="geometry.maximum"
    data-slot="circular-progress"
    :data-wavy="wavy || undefined"
    :data-state="geometry.state"
    :viewBox="`0 0 ${size} ${size}`"
    :width="size"
    :height="size"
    :stroke-width="strokeWidth"
    fill="none"
    :class="cn(props.class)"
  >
    <g v-if="wave" data-slot="circular-progress-wave-ring" aria-hidden="true">
      <path data-slot="circular-progress-track" :d="wave.track" />
      <path data-slot="circular-progress-indicator" :d="wave.indicator" />
    </g>
    <template v-else>
      <circle
        data-slot="circular-progress-track"
        :cx="geometry.center"
        :cy="geometry.center"
        :r="geometry.radius"
      />
      <circle
        v-if="geometry.value !== 0"
        data-slot="circular-progress-indicator"
        :cx="geometry.center"
        :cy="geometry.center"
        :r="geometry.radius"
        pathLength="100"
        :stroke-dasharray="geometry.indicatorDash"
        :stroke-dashoffset="geometry.indicatorOffset"
        stroke-linecap="round"
      />
    </template>
  </svg>
</template>
