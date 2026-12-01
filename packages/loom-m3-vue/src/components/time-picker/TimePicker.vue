<script lang="ts">
import type { ClassValue, TimePickerMode } from '@southneuhof/loom-m3-core'

export type { TimePickerMode } from '@southneuhof/loom-m3-core'

export interface TimePickerProps {
  locale?: string
  hourCycle?: 12 | 24
  orientation?: 'vertical' | 'horizontal'
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { timePickerMode } from '@southneuhof/loom-m3-core/icons'
import {
  displayHour, formatTime, padTimePart, parseTime, parseTimePart, resolveHourCycle, resolveTimeLocale, storedHour,
  timeDigitNormalizer, timeNumberFormat, timePartLimits, timePeriodLabels, type ClockTime, type TimePart,
} from '@southneuhof/loom-m3-core/time-picker'
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Button as SdkButton } from '@ui-sdk/vue/button'
import { IconButton } from '../icon-button'
import TimePickerDial from './TimePickerDial.vue'
import TimePickerWheel from './TimePickerWheel.vue'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<TimePickerProps>(), {
  orientation: 'vertical',
})
const modelValue = defineModel<string>()
const mode = defineModel<TimePickerMode>('mode', { default: 'dial' })
const emit = defineEmits<{ 'update:valid': [value: boolean] }>()
const time = computed(() => parseTime(modelValue.value))
const locale = computed(() => resolveTimeLocale(props.locale))
const hourCycle = computed(() => resolveHourCycle(locale.value, props.hourCycle))
const periodNames = computed(() => timePeriodLabels(locale.value))
const number = computed(() => timeNumberFormat(locale.value))
const normalizeDigits = computed(() => timeDigitNormalizer(locale.value))
const hourLimits = computed(() => timePartLimits('hour', hourCycle.value))
const minimumHour = computed(() => hourLimits.value[0])
const maximumHour = computed(() => hourLimits.value[1])
const part = ref<TimePart>('hour')
const visualMode = ref<Exclude<TimePickerMode, 'input'>>()
const uid = useId()
const hourInput = useTemplateRef('hourInput')
const inputErrorId = `time-picker-${uid}-error`
const entry = ref({ hour: '', minute: '', pm: false })

const shownHour = computed({
  get: () => displayHour(time.value.hour, hourCycle.value),
  set: (hour: number) => update({ hour: storedHour(hour, hourCycle.value, time.value.hour >= 12) }),
})
const minuteSelection = computed({
  get: () => time.value.minute,
  set: (minute: number) => update({ minute }),
})
const pm = computed(() => mode.value === 'input' ? entry.value.pm : time.value.hour >= 12)

const entryHour = computed(() => parseTimePart(entry.value.hour))
const entryMinute = computed(() => parseTimePart(entry.value.minute))
const validHour = computed(() => entryHour.value >= minimumHour.value && entryHour.value <= maximumHour.value)
const validMinute = computed(() => entryMinute.value >= 0 && entryMinute.value <= 59)
const isValid = computed(() => mode.value !== 'input' || validHour.value && validMinute.value)

function update(change: Partial<ClockTime>) {
  modelValue.value = formatTime({ ...time.value, ...change })
}

function textTime(): ClockTime {
  return {
    ...time.value,
    hour: storedHour(entryHour.value, hourCycle.value, entry.value.pm),
    minute: entryMinute.value,
  }
}

function publishEntry() {
  if (validHour.value && validMinute.value) modelValue.value = formatTime(textTime())
}

function editEntry(field: TimePart, event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  const value = event.target.value
  const normalized = normalizeDigits.value(value)
  entry.value[field] = normalized
  if (value !== normalized) event.target.value = normalized
  publishEntry()
}

function padEntry(field: TimePart) {
  if (field === 'hour' && validHour.value) entry.value.hour = padTimePart(entryHour.value)
  if (field === 'minute' && validMinute.value) entry.value.minute = padTimePart(entryMinute.value)
}

function selectPeriod(value: boolean) {
  if (mode.value === 'input') {
    entry.value.pm = value
    publishEntry()
  } else {
    update({ hour: storedHour(time.value.hour, hourCycle.value, value) })
  }
}

function selectDial(value: number) {
  if (part.value === 'hour') shownHour.value = value
  else minuteSelection.value = value
}

async function toggleMode() {
  if (mode.value === 'input') {
    if (visualMode.value) mode.value = visualMode.value
  } else {
    visualMode.value = mode.value
    mode.value = 'input'
    await nextTick()
    hourInput.value?.focus()
    hourInput.value?.select()
  }
}

watch([time, hourCycle, mode], ([next, nextCycle, nextMode], previous) => {
  if (nextMode !== 'input') visualMode.value = nextMode
  if (nextMode === 'dial' && previous?.[2] !== nextMode) part.value = 'hour'
  if (previous?.[2] === 'input' && nextMode === 'input' && previous[1] === nextCycle &&
    validHour.value && validMinute.value && formatTime(textTime()) === formatTime(next)) return
  entry.value = { hour: padTimePart(displayHour(next.hour, nextCycle)), minute: padTimePart(next.minute), pm: next.hour >= 12 }
}, { immediate: true })

watch(isValid, value => emit('update:valid', value), { immediate: true })

const modeToggleLabel = computed(() => mode.value !== 'input' ? 'Switch to keyboard input'
  : visualMode.value === 'scroll' ? 'Switch to scroll picker' : 'Switch to clock dial')
const toggleAttrs = computed(() => ({ 'aria-label': modeToggleLabel.value }))

useRipple()
</script>

<template>
  <div
    data-slot="time-picker"
    :data-hour-cycle="hourCycle"
    :data-mode="mode"
    :data-orientation="orientation"
    role="group"
    aria-label="Time picker"
    :class="cn(props.class)"
  >
    <div data-slot="time-picker-content">
      <div data-slot="time-picker-controls">
        <div v-if="mode === 'scroll'" data-slot="time-picker-pair">
          <TimePickerWheel
            v-model="shownHour"
            label="Hour"
            :min="minimumHour"
            :max="maximumHour"
            :locale="locale"
            :disabled="disabled"
          />
          <span data-slot="time-picker-separator" aria-hidden="true">:</span>
          <TimePickerWheel v-model="minuteSelection" label="Minute" :min="0" :max="59" :locale="locale" :disabled="disabled" />
        </div>

        <div v-else-if="mode === 'input'" data-slot="time-picker-pair">
          <input
            type="text"
            inputmode="numeric"
            maxlength="2"
            autocomplete="off"
            spellcheck="false"
            ref="hourInput"
            data-slot="time-picker-hour-input"
            aria-label="Hour"
            :value="entry.hour"
            :disabled="disabled"
            :aria-invalid="!validHour || undefined"
            :aria-describedby="!validHour ? inputErrorId : undefined"
            @input="editEntry('hour', $event)"
            @blur="padEntry('hour')"
          >
          <span data-slot="time-picker-separator" aria-hidden="true">:</span>
          <input
            type="text"
            inputmode="numeric"
            maxlength="2"
            autocomplete="off"
            spellcheck="false"
            data-slot="time-picker-minute-input"
            aria-label="Minute"
            :value="entry.minute"
            :disabled="disabled"
            :aria-invalid="!validMinute || undefined"
            :aria-describedby="!validMinute ? inputErrorId : undefined"
            @input="editEntry('minute', $event)"
            @blur="padEntry('minute')"
          >
        </div>

        <div v-else data-slot="time-picker-pair" role="group" aria-label="Dial selection">
          <SdkButton type="button" :disabled="disabled" :aria-pressed="part === 'hour'" @click="part = 'hour'">
            <template #render="{ props: bindings }">
              <button v-bind="bindings" data-slot="time-picker-hour">
                <span class="sr-only">Hour </span>{{ number.format(shownHour) }}
              </button>
            </template>
          </SdkButton>
          <span data-slot="time-picker-separator" aria-hidden="true">:</span>
          <SdkButton type="button" :disabled="disabled" :aria-pressed="part === 'minute'" @click="part = 'minute'">
            <template #render="{ props: bindings }">
              <button v-bind="bindings" data-slot="time-picker-minute">
                <span class="sr-only">Minute </span>{{ number.format(time.minute) }}
              </button>
            </template>
          </SdkButton>
        </div>

        <div
          v-if="hourCycle === 12"
          role="group"
          data-slot="time-picker-period-group"
          aria-label="Day period"
        >
          <SdkButton
            v-for="(label, index) in periodNames"
            :key="index"
            type="button"
            :disabled="disabled"
            :aria-pressed="pm === Boolean(index)"
            @click="selectPeriod(Boolean(index))"
          >
            <template #render="{ props: bindings }">
              <button v-bind="bindings" data-slot="time-picker-period">{{ label }}</button>
            </template>
          </SdkButton>
        </div>
      </div>

      <TimePickerDial
        v-if="mode === 'dial'"
        :part="part"
        :value="part === 'hour' ? shownHour : time.minute"
        :hour-cycle="hourCycle"
        :locale="locale"
        :disabled="disabled"
        @select="selectDial"
        @next="part = 'minute'"
      />
    </div>

    <p v-if="!isValid" :id="inputErrorId" data-slot="time-picker-input-error" role="status">
      {{ !validHour ? `Enter an hour from ${minimumHour} to ${maximumHour}.` : 'Enter a minute from 0 to 59.' }}
    </p>

    <div
      v-if="mode !== 'input' || visualMode || $slots.actions"
      :data-slot="$slots.actions ? 'time-picker-actions' : undefined"
    >
      <IconButton
        v-if="mode !== 'input' || visualMode"
        variant="standard"
        data-time-mode-toggle
        :disabled="disabled"
        v-bind="toggleAttrs"
        @click="toggleMode"
      >
        <svg v-bind="timePickerMode.svg" width="24" height="24"
          aria-hidden="true" :data-mode="mode" :data-visual-mode="visualMode">
          <path data-time-icon="keyboard" v-bind="timePickerMode.paths.keyboard" />
          <path data-time-icon="dial" v-bind="timePickerMode.paths.dial" />
          <path data-time-icon="scroll" v-bind="timePickerMode.paths.scroll" />
        </svg>
      </IconButton>
      <slot name="actions" />
    </div>
  </div>
</template>
