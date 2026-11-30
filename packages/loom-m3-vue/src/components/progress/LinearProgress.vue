<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface LinearProgressProps {
  modelValue?: number | null
  max?: number
  wavy?: boolean
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { computed, useId } from 'vue'
import { cn, progressMax, progressValue } from '@southneuhof/loom-m3-core'

const props = withDefaults(defineProps<LinearProgressProps>(), {
  modelValue: null,
  max: 100,
  ariaLabel: 'Progress',
})
const maximum = computed(() => progressMax(props.max))
const value = computed(() => progressValue(props.modelValue, maximum.value))
const percent = computed(() => (value.value ?? 0) / maximum.value * 100)
const trackStart = computed(() => percent.value > 0 ? `min(100%, calc(${percent.value}% + 4px))` : '0px')
const state = computed(() => value.value === null ? 'indeterminate' : value.value === maximum.value ? 'complete' : 'loading')
const waveId = useId()
</script>

<template>
  <div
    role="progressbar"
    :aria-label="ariaLabel"
    aria-valuemin="0"
    :aria-valuemax="maximum"
    :aria-valuenow="value ?? undefined"
    data-slot="linear-progress"
    :data-state="state"
    :data-value="value ?? undefined"
    :data-max="maximum"
    :data-wavy="wavy"
    :class="cn(props.class)"
    :style="{ '--m3-progress-width': `${percent}%`, '--m3-progress-track-start': trackStart }"
  >
    <span data-slot="linear-progress-track" />
    <div data-slot="linear-progress-indicator" :data-state="state" :data-value="value ?? undefined" :data-max="maximum">
      <svg v-if="wavy" data-slot="linear-progress-wave" aria-hidden="true">
        <defs>
          <pattern :id="waveId" width="24" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 5C4 1 8 1 12 5S20 9 24 5" fill="none" stroke="currentColor" stroke-width="3" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="`url(#${waveId})`" />
      </svg>
    </div>
    <span v-if="value !== null" data-slot="linear-progress-stop" />
  </div>
</template>
