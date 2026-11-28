<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SliderProps {
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  showStops?: boolean
  showValueIndicator?: boolean
  orientation?: 'horizontal' | 'vertical'
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui'
import { computed } from 'vue'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<SliderProps>(), {
  min: 0,
  max: 100,
  step: 1,
  showValueIndicator: true,
  orientation: 'horizontal',
})
const modelValue = defineModel<number[]>({ default: () => [0] })
const horizontal = computed(() => props.orientation === 'horizontal')
const stops = computed(() => {
  const span = props.max - props.min
  const steps = span / props.step
  if (!props.showStops || !Number.isFinite(steps) || steps <= 0 || steps > 25) return []
  return Array.from({ length: Math.floor(steps + 1e-10) + 1 }, (_, index) => ({
    value: props.min + index * props.step,
    offset: `calc(2px + (100% - 4px) * ${Math.min(1, index / steps)})`,
  }))
})
const activeStart = computed(() => modelValue.value.length > 1 ? Math.min(...modelValue.value) : props.min)
const activeEnd = computed(() => Math.max(...modelValue.value))
</script>

<template>
  <SliderRoot
    :model-value="modelValue"
    :min="min"
    :max="max"
    :step="step"
    :disabled="disabled"
    :orientation="orientation"
    data-slot="slider"
    @update:model-value="next => { if (next) modelValue = next }"
    :class="cn('relative flex touch-none select-none items-center data-disabled:opacity-38', horizontal ? 'h-12 w-full' : 'h-36 w-12 flex-col', props.class)"
  >
    <SliderTrack
      data-slot="slider-track"
      :class="cn('relative grow overflow-hidden rounded-m3-sm bg-secondary-container', horizontal ? 'h-4' : 'w-4')"
    >
      <SliderRange data-slot="slider-range" :class="cn('absolute bg-primary', horizontal ? 'h-full' : 'w-full')" />
      <span
        v-for="stop in stops"
        :key="stop.value"
        data-slot="slider-stop"
        aria-hidden="true"
        :class="cn(
          'pointer-events-none absolute size-1 rounded-full',
          horizontal ? 'top-1/2 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2' : 'left-1/2 -translate-x-1/2 translate-y-1/2',
          stop.value >= activeStart && stop.value <= activeEnd ? 'bg-on-primary' : 'bg-on-secondary-container',
        )"
        :style="horizontal ? { insetInlineStart: stop.offset } : { bottom: stop.offset }"
      />
    </SliderTrack>
    <SliderThumb
      v-for="(value, index) in modelValue"
      :key="index"
      data-slot="slider-thumb"
      v-bind="{ 'aria-label': ariaLabel && modelValue.length > 1 ? `${ariaLabel} ${index + 1}` : ariaLabel }"
      :class="cn('group bg-primary m3-focus-ring m3-touch-target cursor-grab active:cursor-grabbing data-disabled:cursor-default', horizontal ? 'h-11 w-1 active:w-0.5' : 'h-1 w-11 active:h-0.5')"
    >
      <span
        v-if="showValueIndicator"
        data-slot="slider-value-indicator"
        aria-hidden="true"
        :class="cn(
          'pointer-events-none invisible absolute rounded-full bg-inverse-surface px-3 py-1 m3-label-large text-inverse-on-surface tabular-nums group-focus:visible group-active:visible',
          horizontal ? 'bottom-full left-1/2 mb-2 -translate-x-1/2' : 'start-full top-1/2 ms-2 -translate-y-1/2',
        )"
      >{{ value }}</span>
    </SliderThumb>
  </SliderRoot>
</template>

<style scoped>
[data-slot='slider-thumb'] {
  --handle-length: 44px;
  --handle-thickness: 4px;

  border-radius: calc(min(var(--handle-length), var(--handle-thickness)) / 2);
  transition-property: width, height, border-radius;
  transition-duration: var(--md-sys-motion-spring-fast-spatial-duration);
  transition-timing-function: var(--md-sys-motion-spring-fast-spatial);
}

[data-slot='slider-thumb']:active {
  --handle-thickness: 2px;
}
</style>
