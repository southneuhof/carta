<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import { moveTimeChoice, timeNumberFormat, wheelIndex, wheelOptions } from '@southneuhof/loom-m3-core/time-picker'

const props = defineProps<{
  label: string
  min: number
  max: number
  locale: string
  disabled?: boolean
}>()
const value = defineModel<number>({ required: true })
const wheel = useTemplateRef('wheel')
const number = computed(() => timeNumberFormat(props.locale))
const choices = computed(() => wheelOptions([props.min, props.max]))

function stepSize() {
  return wheel.value?.firstElementChild?.getBoundingClientRect().height ?? 0
}

function indexAtCenter() {
  return wheelIndex(wheel.value?.scrollTop ?? 0, stepSize(), choices.value.length)
}

function align() {
  if (wheel.value && indexAtCenter() !== value.value - props.min) {
    wheel.value.scrollTop = (value.value - props.min) * stepSize()
  }
}

function select(next: number) {
  if (!props.disabled) value.value = next
}

function onScroll() {
  select(props.min + indexAtCenter())
}

function onKeyDown(event: KeyboardEvent) {
  if (props.disabled) return
  const next = moveTimeChoice(event.key, value.value, [props.min, props.max])
  if (next === undefined) return
  select(next)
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
    @scroll.passive="onScroll"
    @keydown="onKeyDown"
  >
    <div
      v-for="candidate in choices"
      :key="candidate"
      aria-hidden="true"
      data-slot="time-picker-wheel-option"
      :aria-selected="candidate === value"
      @click="select(candidate)"
    >{{ number.format(candidate) }}</div>
  </div>
</template>
