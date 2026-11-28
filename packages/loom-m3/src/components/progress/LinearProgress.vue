<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface LinearProgressProps {
  modelValue?: number | null
  max?: number
  wavy?: boolean
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ProgressIndicator, ProgressRoot } from 'reka-ui'
import { computed, useId } from 'vue'
import { cn } from '../../lib/cn'
import { progressMax, progressValue } from './value'

const props = withDefaults(defineProps<LinearProgressProps>(), {
  modelValue: null,
  max: 100,
  ariaLabel: 'Progress',
})
const maximum = computed(() => progressMax(props.max))
const value = computed(() => progressValue(props.modelValue, maximum.value))
const percent = computed(() => (value.value ?? 0) / maximum.value * 100)
const trackStart = computed(() => percent.value > 0 ? `min(100%, calc(${percent.value}% + 4px))` : '0px')
const waveId = useId()
</script>

<template>
  <ProgressRoot
    :model-value="value"
    :max="maximum"
    :get-value-label="() => ariaLabel"
    data-slot="linear-progress"
    :data-wavy="wavy"
    :class="cn('relative w-full overflow-hidden', wavy ? 'h-2.5' : 'h-1', props.class)"
  >
    <span
      data-slot="linear-progress-track"
      class="absolute inset-e-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-secondary-container"
      :style="{ insetInlineStart: trackStart }"
    />
    <ProgressIndicator
      data-slot="linear-progress-indicator"
      :class="cn(
        'absolute inset-s-0 overflow-hidden rounded-full',
        wavy ? 'inset-y-0 text-primary' : 'top-1/2 h-1 -translate-y-1/2 bg-primary',
      )"
      :style="{ width: value === null ? '36%' : `${percent}%` }"
    >
      <svg v-if="wavy" data-slot="linear-progress-wave" aria-hidden="true" class="block h-full">
        <defs>
          <pattern :id="waveId" width="24" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 5C4 1 8 1 12 5S20 9 24 5" fill="none" stroke="currentColor" stroke-width="3" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="`url(#${waveId})`" />
      </svg>
    </ProgressIndicator>
    <span
      v-if="value !== null"
      data-slot="linear-progress-stop"
      class="absolute inset-e-0 top-1/2 size-1 -translate-y-1/2 rounded-full bg-primary"
    />
  </ProgressRoot>
</template>

<style scoped>
[data-slot='linear-progress-indicator'][data-state='indeterminate'] {
  --slide-start: -100%;
  --slide-end: 278%;

  animation: linear-slide 1.7s cubic-bezier(.3, 0, .7, 1) infinite;
}

[data-slot='linear-progress-indicator'][data-state='indeterminate']:dir(rtl) {
  --slide-start: 100%;
  --slide-end: -278%;
}

[data-slot='linear-progress-wave'] {
  width: calc(100% + 24px);
  animation: linear-wave 850ms linear infinite;
}

@keyframes linear-slide {
  from { transform: translateX(var(--slide-start)); }
  to { transform: translateX(var(--slide-end)); }
}

@keyframes linear-wave {
  to { transform: translateX(-24px); }
}

@media (prefers-reduced-motion: reduce) {
  [data-slot='linear-progress-indicator'][data-state='indeterminate'],
  [data-slot='linear-progress-wave'] {
    animation: none;
  }
}
</style>
