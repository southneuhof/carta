<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  label: string
  min: number
  max: number
  locale: string
  disabled?: boolean
}>()
const value = defineModel<number>({ required: true })
const wheel = useTemplateRef('wheel')
const number = computed(() => new Intl.NumberFormat(props.locale, {
  minimumIntegerDigits: 2,
  useGrouping: false,
}))
const choices = computed(() => Array.from({ length: props.max - props.min + 1 }, (_, index) => props.min + index))

function stepSize() {
  return wheel.value?.firstElementChild?.getBoundingClientRect().height ?? 0
}

function indexAtCenter() {
  const step = stepSize()
  return wheel.value && step ? Math.round(wheel.value.scrollTop / step) : 0
}

function align() {
  if (wheel.value && indexAtCenter() !== value.value - props.min) {
    wheel.value.scrollTop = (value.value - props.min) * stepSize()
  }
}

function select(next: number) {
  if (!props.disabled) value.value = Math.min(props.max, Math.max(props.min, next))
}

function onScroll() {
  select(props.min + indexAtCenter())
}

function onKeyDown(event: KeyboardEvent) {
  if (props.disabled) return
  switch (event.key) {
    case 'ArrowUp':
    case 'ArrowRight':
      select(value.value + 1)
      break
    case 'ArrowDown':
    case 'ArrowLeft':
      select(value.value - 1)
      break
    case 'Home':
      select(props.min)
      break
    case 'End':
      select(props.max)
      break
    default:
      return
  }
  event.preventDefault()
}

onMounted(align)
watch([value, () => props.min], align, { flush: 'post' })
</script>

<template>
  <div
    ref="wheel"
    role="spinbutton"
    data-slot="time-picker-wheel"
    :tabindex="disabled ? -1 : 0"
    :aria-label="label"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="value"
    :aria-valuetext="number.format(value)"
    :aria-disabled="disabled || undefined"
    class="relative h-35 min-w-0 snap-y snap-mandatory overscroll-y-contain rounded-m3-lg bg-surface-container-lowest py-10.5 [scrollbar-width:none] m3-focus-ring"
    :class="disabled ? 'overflow-hidden opacity-38' : 'overflow-y-auto'"
    @scroll.passive="onScroll"
    @keydown="onKeyDown"
  >
    <div
      v-for="candidate in choices"
      :key="candidate"
      aria-hidden="true"
      class="flex h-14 snap-center items-center justify-center tabular-nums"
      :class="[candidate === value ? 'text-on-surface m3-display-large' : 'text-on-surface-variant m3-display-medium', !disabled && 'cursor-pointer']"
      @click="select(candidate)"
    >{{ number.format(candidate) }}</div>
  </div>
</template>
