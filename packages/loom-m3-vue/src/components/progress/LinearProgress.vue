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
import { linearWave } from '@southneuhof/loom-m3-core/icons'
import { computed, useId } from 'vue'
import { progress } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = withDefaults(defineProps<LinearProgressProps>(), {
  modelValue: null,
  max: 100,
  ariaLabel: 'Progress',
})
const geometry = computed(() => progress(props.modelValue, props.max))
const waveId = useId()
</script>

<template>
  <div
    role="progressbar"
    :aria-label="ariaLabel"
    aria-valuemin="0"
    :aria-valuemax="geometry.maximum"
    :aria-valuenow="geometry.value ?? undefined"
    data-slot="linear-progress"
    :data-state="geometry.state"
    :data-value="geometry.value ?? undefined"
    :data-max="geometry.maximum"
    :data-wavy="wavy"
    :class="cn(props.class)"
    :style="{ '--m3-progress-width': `${geometry.percent ?? 0}%` }"
  >
    <span data-slot="linear-progress-track" />
    <div data-slot="linear-progress-indicator" :data-state="geometry.state" :data-value="geometry.value ?? undefined" :data-max="geometry.maximum">
      <svg v-if="wavy" data-slot="linear-progress-wave" aria-hidden="true">
        <defs>
          <pattern :id="waveId" v-bind="linearWave.pattern">
            <path v-bind="linearWave.path" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="`url(#${waveId})`" />
      </svg>
    </div>
    <span v-if="geometry.value !== null" data-slot="linear-progress-stop" />
  </div>
</template>
