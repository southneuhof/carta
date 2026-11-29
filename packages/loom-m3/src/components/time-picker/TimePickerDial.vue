<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  part: 'hour' | 'minute'
  value: number
  hourCycle: 12 | 24
  locale: string
  disabled?: boolean
}>()
const emit = defineEmits<{ select: [value: number]; next: [] }>()
const isHour = computed(() => props.part === 'hour')
const is24HourDial = computed(() => isHour.value && props.hourCycle === 24)
const minimum = computed(() => isHour.value && props.hourCycle === 12 ? 1 : 0)
const maximum = computed(() => isHour.value ? props.hourCycle === 24 ? 23 : 12 : 59)
const steps = computed(() => isHour.value ? 12 : 60)
const number = computed(() => new Intl.NumberFormat(props.locale, {
  minimumIntegerDigits: isHour.value && !is24HourDial.value ? 1 : 2,
  useGrouping: false,
}))
const ariaNumber = computed(() => new Intl.NumberFormat(props.locale, { useGrouping: false }))
const labels = computed(() => {
  if (!isHour.value) return Array.from({ length: 12 }, (_, index) => index * 5)
  if (is24HourDial.value) return Array.from({ length: 24 }, (_, index) => index)
  return Array.from({ length: 12 }, (_, index) => index + 1)
})

function dialAngle(value: number) {
  return value % steps.value / steps.value * Math.PI * 2
}

function dialRadius(value: number) {
  return is24HourDial.value && value >= 12 ? 26 : 40
}

function dialPosition(value: number) {
  const angle = dialAngle(value)
  const radius = dialRadius(value)
  return {
    left: `${50 + Math.sin(angle) * radius}%`,
    top: `${50 - Math.cos(angle) * radius}%`,
  }
}

function readPointer(event: PointerEvent, face: HTMLElement) {
  const bounds = face.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width - 0.5
  const y = (event.clientY - bounds.top) / bounds.height - 0.5
  const radius = Math.hypot(x, y)
  if (radius < 0.1) return false
  const rotation = Math.atan2(x, -y) / (2 * Math.PI) * steps.value
  const step = (Math.round(rotation) + steps.value) % steps.value
  if (is24HourDial.value && radius < 0.33) emit('select', step + 12)
  else emit('select', step < minimum.value ? 12 : step)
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
  switch (event.key) {
    case 'ArrowUp':
    case 'ArrowRight':
      emit('select', props.value < maximum.value ? props.value + 1 : minimum.value)
      break
    case 'ArrowDown':
    case 'ArrowLeft':
      emit('select', props.value > minimum.value ? props.value - 1 : maximum.value)
      break
    case 'Home':
      emit('select', minimum.value)
      break
    case 'End':
      emit('select', maximum.value)
      break
    case 'Enter':
    case ' ':
      if (isHour.value) emit('next')
      break
    default:
      return
  }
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
    :aria-valuemin="minimum"
    :aria-valuemax="maximum"
    :aria-valuenow="value"
    :aria-valuetext="ariaNumber.format(value)"
    :aria-disabled="disabled || undefined"
    class="relative aspect-square w-64 max-w-full shrink-0 touch-none select-none rounded-full bg-surface-container-lowest text-on-surface m3-focus-ring"
    :class="disabled ? 'opacity-38' : 'cursor-pointer'"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @keydown="onKeyDown"
  >
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      <span class="absolute top-1/2 left-1/2 size-2 -translate-1/2 rounded-full bg-primary" />
      <span
        class="absolute bottom-1/2 left-[calc(50%-1px)] w-0.5 origin-bottom rounded-full bg-primary"
        :style="{ height: `${dialRadius(value)}%`, transform: `rotate(${dialAngle(value)}rad)` }"
      />
      <span
        class="absolute grid size-[18.75%] -translate-1/2 place-items-center rounded-full bg-primary text-on-primary"
        :style="dialPosition(value)"
      >
        <span v-if="!labels.includes(value)" class="size-1 rounded-full bg-on-primary" />
      </span>
      <span
        v-for="label in labels"
        :key="label"
        class="absolute -translate-1/2 tabular-nums m3-body-large"
        :class="{ 'text-on-primary': label === value }"
        :style="dialPosition(label)"
      >{{ number.format(label) }}</span>
    </div>
  </div>
</template>
