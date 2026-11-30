<script lang="ts">
import type { ActionSize, ClassValue, Orientation } from '@southneuhof/loom-m3-core'

export interface SliderProps {
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  showStops?: boolean
  showValueIndicator?: boolean
  orientation?: Orientation
  size?: ActionSize
  centered?: boolean
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { Slider as SdkSlider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/vue/slider'
import { computed, mergeProps } from 'vue'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SliderProps>(), {
  min: 0,
  max: 100,
  step: 1,
  showValueIndicator: true,
  orientation: 'horizontal',
  size: 'xs',
})
const modelValue = defineModel<number[]>({ default: () => [0] })
const horizontal = computed(() => props.orientation === 'horizontal')
const centeredTrack = computed(() => props.centered && modelValue.value.length === 1)
const centerValue = computed(() => (props.min + props.max) / 2)
const stops = computed(() => {
  const steps = (props.max - props.min) / props.step
  if (!props.showStops || !Number.isFinite(steps) || steps <= 0 || steps > 25) return []
  return Array.from({ length: Math.floor(steps + 1e-10) + 1 }, (_, index) => ({
    value: props.min + index * props.step,
    offset: `calc(2px + (100% - 4px) * ${Math.min(1, index / steps)})`,
  }))
})
const activeStart = computed(() => centeredTrack.value
  ? Math.min(centerValue.value, ...modelValue.value)
  : modelValue.value.length > 1 ? Math.min(...modelValue.value) : props.min)
const activeEnd = computed(() => centeredTrack.value
  ? Math.max(centerValue.value, ...modelValue.value)
  : Math.max(...modelValue.value))

useRipple()
</script>

<template>
  <SdkSlider
    v-bind="$attrs"
    v-model="modelValue"
    :min="min"
    :max="max"
    :step="step"
    :disabled="disabled"
    :orientation="orientation"
    data-slot="slider"
    :data-size="size"
    :data-centered="centeredTrack || undefined"
    :class="cn(props.class)"
  >
    <template #render="{ props: rootProps, children }">
      <SliderControl>
        <template #render="{ props: controlProps }">
          <div v-bind="mergeProps(controlProps, rootProps)">
            <component :is="children" />
          </div>
        </template>
      </SliderControl>
    </template>
    <SliderTrack data-slot="slider-track">
      <SliderIndicator>
        <template #render="{ props: rangeProps }">
          <div
            v-bind="rangeProps"
            data-slot="slider-range"
            :data-inset-icon="!centeredTrack && modelValue.length === 1 && $slots['inset-icon'] ? '' : undefined"
            :style="centeredTrack ? { width: '', height: '', 'inset-inline-start': '', bottom: '' } : undefined"
          >
            <span v-if="$slots['inset-icon']" data-slot="slider-inset-icon" aria-hidden="true">
              <slot name="inset-icon" />
            </span>
          </div>
        </template>
      </SliderIndicator>
      <span
        v-for="stop in stops"
        :key="stop.value"
        data-slot="slider-stop"
        aria-hidden="true"
        :data-active="(stop.value >= activeStart && stop.value <= activeEnd) || undefined"
        :style="horizontal ? { insetInlineStart: stop.offset } : { bottom: stop.offset }"
      />
    </SliderTrack>
    <SliderThumb
      v-for="(_, index) in modelValue"
      :key="index"
      v-slot="{ state }"
      :index="index"
      data-slot="slider-thumb"
      :aria-label="ariaLabel && modelValue.length > 1 ? `${ariaLabel} ${index + 1}` : ariaLabel"
    >
      <span v-if="showValueIndicator" data-slot="slider-value-indicator" aria-hidden="true">{{ state.thumbValue }}</span>
    </SliderThumb>
  </SdkSlider>
</template>
