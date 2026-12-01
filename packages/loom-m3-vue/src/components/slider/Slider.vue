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
import { resolveSliderGeometry, sliderThumbLabel } from '@southneuhof/loom-m3-core/math/slider'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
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
const modelValue = defineModel<number[]>()
const geometry = computed(() => resolveSliderGeometry({
  min: props.min,
  max: props.max,
  step: props.step,
  values: modelValue.value,
  centered: props.centered,
  showStops: props.showStops,
}))
const values = computed({
  get: () => geometry.value.values,
  set: value => { modelValue.value = value },
})

useRipple()
</script>

<template>
  <SdkSlider
    v-bind="$attrs"
    v-model="values"
    :min="min"
    :max="max"
    :step="step"
    :disabled="disabled"
    :orientation="orientation"
    data-slot="slider"
    :data-size="size"
    :data-centered="geometry.centeredTrack || undefined"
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
            :data-inset-icon="!geometry.centeredTrack && values.length === 1 && $slots['inset-icon'] ? '' : undefined"
            :style="geometry.centeredTrack ? { width: '', height: '', 'inset-inline-start': '', bottom: '', '--m3-slider-active-start': `${geometry.activeStart}%`, '--m3-slider-active-size': `${geometry.activeSize}%` } : undefined"
          >
            <span v-if="$slots['inset-icon']" data-slot="slider-inset-icon" aria-hidden="true">
              <slot name="inset-icon" />
            </span>
          </div>
        </template>
      </SliderIndicator>
      <span
        v-for="stop in geometry.stops"
        :key="stop.value"
        data-slot="slider-stop"
        aria-hidden="true"
        :data-active="geometry.isStopActive(stop.value) || undefined"
        :style="{ '--m3-slider-stop-position': stop.position }"
      />
    </SliderTrack>
    <SliderThumb
      v-for="(_, index) in values"
      :key="index"
      v-slot="{ state }"
      :index="index"
      data-slot="slider-thumb"
      :aria-label="sliderThumbLabel(ariaLabel, values.length, index)"
    >
      <span v-if="showValueIndicator" data-slot="slider-value-indicator" aria-hidden="true">{{ state.thumbValue }}</span>
    </SliderThumb>
  </SdkSlider>
</template>
