<script setup lang="ts">
import { computed } from 'vue'
import {
  dialGeometry, dialPointerValue, dialTicks, moveTimeChoice, timeNumberFormat, timePartLimits, type HourCycle, type TimePart,
} from '@southneuhof/loom-m3-core/time-picker'

const props = defineProps<{
  part: TimePart
  value: number
  hourCycle: HourCycle
  locale: string
  disabled?: boolean
}>()
const emit = defineEmits<{ select: [value: number]; next: [] }>()
const isHour = computed(() => props.part === 'hour')
const limits = computed(() => timePartLimits(props.part, props.hourCycle))
const number = computed(() => timeNumberFormat(props.locale, isHour.value && props.hourCycle === 12 ? 1 : 2))
const ariaNumber = computed(() => timeNumberFormat(props.locale, 1))
const labels = computed(() => dialTicks(props.part, props.hourCycle))
const hand = computed(() => dialGeometry(props.value, props.part, props.hourCycle))

function dialPosition(value: number) {
  const { left, top } = dialGeometry(value, props.part, props.hourCycle)
  return { left, top }
}

function readPointer(event: PointerEvent, face: HTMLElement) {
  const bounds = face.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width - 0.5
  const y = (event.clientY - bounds.top) / bounds.height - 0.5
  const value = dialPointerValue(x, y, props.part, props.hourCycle)
  if (value === undefined) return false
  emit('select', value)
  return true
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
  event.currentTarget.focus({ preventScroll: true })
  event.currentTarget.setPointerCapture(event.pointerId)
  readPointer(event, event.currentTarget)
}

function onPointerMove(event: PointerEvent) {
  if (props.disabled || !(event.currentTarget instanceof HTMLElement) || !event.currentTarget.hasPointerCapture(event.pointerId)) return
  readPointer(event, event.currentTarget)
}

function onPointerUp(event: PointerEvent) {
  if (props.disabled || !(event.currentTarget instanceof HTMLElement) || !event.currentTarget.hasPointerCapture(event.pointerId)) return
  if (readPointer(event, event.currentTarget) && isHour.value) emit('next')
}

function onKeyDown(event: KeyboardEvent) {
  if (props.disabled) return
  const next = moveTimeChoice(event.key, props.value, limits.value, true)
  if (next !== undefined) emit('select', next)
  else if (event.key === 'Enter' || event.key === ' ') {
    if (isHour.value) emit('next')
  } else return
  event.preventDefault()
}
</script>

<template>
  <div
    role="slider"
    data-slot="time-picker-dial"
    :data-part="part"
    :tabindex="disabled ? -1 : 0"
    :aria-label="isHour ? 'Clock hours' : 'Clock minutes'"
    :aria-valuemin="limits[0]"
    :aria-valuemax="limits[1]"
    :aria-valuenow="value"
    :aria-valuetext="ariaNumber.format(value)"
    :aria-disabled="disabled || undefined"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @keydown="onKeyDown"
  >
    <div data-slot="time-picker-dial-hand" aria-hidden="true">
      <span data-slot="time-picker-dial-center" />
      <span
        data-slot="time-picker-dial-arm"
        :style="{ height: `${hand.radius}%`, transform: `rotate(${hand.angle}rad)` }"
      />
      <span
        data-slot="time-picker-dial-indicator"
        :style="{ left: hand.left, top: hand.top }"
      >
        <span v-if="!labels.includes(value)" data-slot="time-picker-dial-tick" />
      </span>
      <span
        v-for="label in labels"
        :key="label"
        data-slot="time-picker-dial-label"
        :data-selected="label === value || undefined"
        :style="dialPosition(label)"
      >{{ number.format(label) }}</span>
    </div>
  </div>
</template>
