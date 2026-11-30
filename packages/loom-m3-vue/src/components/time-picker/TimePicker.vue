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

interface ClockTime {
  hour: number
  minute: number
  second: number
}

const zeroTime: ClockTime = { hour: 0, minute: 0, second: 0 }
const pad = (value: number) => String(value).padStart(2, '0')

function parseTime(value: string | undefined): ClockTime {
  const match = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(value ?? '')
  if (!match) return zeroTime
  const hour = Number(match[1])
  const minute = Number(match[2])
  const second = Number(match[3] ?? 0)
  return hour < 24 && minute < 60 && second < 60 ? { hour, minute, second } : zeroTime
}

function formatTime({ hour, minute, second }: ClockTime) {
  return `${pad(hour)}:${pad(minute)}:${pad(second)}`
}

export function normalizeTime(value: string | undefined) {
  return formatTime(parseTime(value))
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { cn } from '@southneuhof/loom-m3-core'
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
const locale = computed(() => {
  try {
    return Intl.getCanonicalLocales(props.locale)[0] ?? new Intl.DateTimeFormat().resolvedOptions().locale
  } catch {
    return new Intl.DateTimeFormat().resolvedOptions().locale
  }
})
const hourCycle = computed(() => props.hourCycle ?? (
  new Intl.DateTimeFormat(locale.value, { hour: 'numeric' }).resolvedOptions().hour12 ? 12 : 24
))
const periodNames = computed(() => {
  const formatter = new Intl.DateTimeFormat(locale.value, { hour: 'numeric', hourCycle: 'h12', timeZone: 'UTC' })
  return [0, 12].map((hour, index) => formatter.formatToParts(Date.UTC(1970, 0, 1, hour))
    .find(part => part.type === 'dayPeriod')?.value ?? (index ? 'PM' : 'AM'))
})
const number = computed(() => new Intl.NumberFormat(locale.value, { minimumIntegerDigits: 2, useGrouping: false }))
const digits = computed(() => new Intl.NumberFormat(locale.value, { useGrouping: false }))
const minimumHour = computed(() => hourCycle.value === 12 ? 1 : 0)
const maximumHour = computed(() => hourCycle.value === 12 ? 12 : 23)
const part = ref<'hour' | 'minute'>('hour')
const visualMode = ref<Exclude<TimePickerMode, 'input'>>()
const uid = useId()
const hourInput = useTemplateRef('hourInput')
const inputErrorId = `time-picker-${uid}-error`
const entry = ref({ hour: '', minute: '', pm: false })

function toShownHour(hour: number) {
  return hourCycle.value === 12 ? hour % 12 || 12 : hour
}

function toStoredHour(hour: number, pm: boolean) {
  return hourCycle.value === 12 ? hour % 12 + (pm ? 12 : 0) : hour
}

const shownHour = computed({
  get: () => toShownHour(time.value.hour),
  set: (hour: number) => update({ hour: toStoredHour(hour, time.value.hour >= 12) }),
})
const minuteSelection = computed({
  get: () => time.value.minute,
  set: (minute: number) => update({ minute }),
})
const pm = computed(() => mode.value === 'input' ? entry.value.pm : time.value.hour >= 12)

function numberFromEntry(value: string) {
  return /^\d{1,2}$/.test(value) ? Number(value) : Number.NaN
}

const entryHour = computed(() => numberFromEntry(entry.value.hour))
const entryMinute = computed(() => numberFromEntry(entry.value.minute))
const validHour = computed(() => entryHour.value >= minimumHour.value && entryHour.value <= maximumHour.value)
const validMinute = computed(() => entryMinute.value >= 0 && entryMinute.value <= 59)
const isValid = computed(() => mode.value !== 'input' || validHour.value && validMinute.value)

function update(change: Partial<ClockTime>) {
  modelValue.value = formatTime({ ...time.value, ...change })
}

function textTime(): ClockTime {
  return {
    hour: toStoredHour(entryHour.value, entry.value.pm),
    minute: entryMinute.value,
    second: time.value.second,
  }
}

function publishEntry() {
  if (validHour.value && validMinute.value) modelValue.value = formatTime(textTime())
}

function editEntry(field: 'hour' | 'minute', event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  const value = event.target.value
  const normalized = Array.from(value, (character) => {
    if (/\d/.test(character)) return character
    const digit = Array.from({ length: 10 }, (_, index) => digits.value.format(index)).indexOf(character)
    return digit === -1 ? character : String(digit)
  }).join('')
  entry.value[field] = normalized
  if (value !== normalized) event.target.value = normalized
  publishEntry()
}

function padEntry(field: 'hour' | 'minute') {
  if (field === 'hour' && validHour.value) entry.value.hour = pad(entryHour.value)
  if (field === 'minute' && validMinute.value) entry.value.minute = pad(entryMinute.value)
}

function selectPeriod(value: boolean) {
  if (mode.value === 'input') {
    entry.value.pm = value
    publishEntry()
  } else {
    update({ hour: time.value.hour % 12 + (value ? 12 : 0) })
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
  entry.value = { hour: pad(toShownHour(next.hour)), minute: pad(next.minute), pm: next.hour >= 12 }
}, { immediate: true })

watch(isValid, value => emit('update:valid', value), { immediate: true })

const digitClass = 'block h-30 w-full min-w-0 rounded-m3-lg text-center tabular-nums m3-display-large m3-focus-ring disabled:opacity-38'
const digitNeutral = 'bg-surface-container-lowest text-on-surface'
const pairClass = 'grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_1rem_minmax(0,1fr)] items-start'
const modeToggleLabel = computed(() => mode.value !== 'input' ? 'Switch to keyboard input'
  : visualMode.value === 'scroll' ? 'Switch to scroll picker' : 'Switch to clock dial')
const toggleAttrs = computed(() => ({ 'aria-label': modeToggleLabel.value }))

useRipple()
</script>

<template>
  <div data-slot="time-picker" :data-hour-cycle="hourCycle" :data-mode="mode" role="group" aria-label="Time picker" :class="cn(
      'relative grid w-64 max-w-full min-w-0 gap-3',
      hourCycle === 12 && 'w-70',
      mode === 'scroll' && !$slots.actions && 'w-66',
      mode === 'dial' && orientation === 'horizontal' && 'sm:w-[34.25rem]',
      props.class,
    )">
    <div data-slot="time-picker-content" :class="cn('flex min-w-0 flex-col items-center gap-3', mode === 'dial' && orientation === 'horizontal' && 'sm:flex-row sm:items-start')">
      <div data-slot="time-picker-controls" :class="cn(
        'flex w-full max-w-70 min-w-0 items-start gap-2',
        mode === 'scroll' && hourCycle === 24 && !$slots.actions && 'pe-12',
        mode === 'dial' && orientation === 'horizontal' && 'sm:w-70',
      )">
        <div v-if="mode === 'scroll'" data-slot="time-picker-pair" :class="pairClass">
          <TimePickerWheel
            v-model="shownHour"
            label="Hour"
            :min="minimumHour"
            :max="maximumHour"
            :locale="locale"
            :disabled="disabled"
          />
          <span data-slot="time-picker-separator" aria-hidden="true" class="self-center text-center m3-display-large">:</span>
          <TimePickerWheel v-model="minuteSelection" label="Minute" :min="0" :max="59" :locale="locale" :disabled="disabled" />
        </div>

        <div v-else-if="mode === 'input'" data-slot="time-picker-pair" :class="pairClass">
          <label class="grid min-w-0 gap-1">
            <input
              type="text"
              inputmode="numeric"
              maxlength="2"
              autocomplete="off"
              spellcheck="false"
              ref="hourInput"
              data-slot="time-picker-hour-input"
              :value="entry.hour"
              :disabled="disabled"
              :aria-invalid="!validHour || undefined"
              :aria-describedby="!validHour ? inputErrorId : undefined"
              :class="cn(digitClass, validHour ? digitNeutral : 'bg-error-container text-on-error-container')"
              @input="editEntry('hour', $event)"
              @blur="padEntry('hour')"
            >
            <span class="sr-only">Hour</span>
          </label>
          <span data-slot="time-picker-separator" aria-hidden="true" class="grid h-30 place-items-center m3-display-large">:</span>
          <label class="grid min-w-0 gap-1">
            <input
              type="text"
              inputmode="numeric"
              maxlength="2"
              autocomplete="off"
              spellcheck="false"
              data-slot="time-picker-minute-input"
              :value="entry.minute"
              :disabled="disabled"
              :aria-invalid="!validMinute || undefined"
              :aria-describedby="!validMinute ? inputErrorId : undefined"
              :class="cn(digitClass, validMinute ? digitNeutral : 'bg-error-container text-on-error-container')"
              @input="editEntry('minute', $event)"
              @blur="padEntry('minute')"
            >
            <span class="sr-only">Minute</span>
          </label>
        </div>

        <div v-else data-slot="time-picker-pair" :class="pairClass" role="group" aria-label="Dial selection">
          <SdkButton type="button" :disabled="disabled" :aria-pressed="part === 'hour'" @click="part = 'hour'">
            <template #render="{ props: bindings }">
              <button v-bind="bindings" data-slot="time-picker-hour">
                <span class="sr-only">Hour </span>{{ number.format(shownHour) }}
              </button>
            </template>
          </SdkButton>
          <span data-slot="time-picker-separator" aria-hidden="true" class="grid h-30 place-items-center m3-display-large">:</span>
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
          :class="cn('grid w-14 shrink-0 gap-2', mode === 'scroll' && !$slots.actions && 'w-10')"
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

    <p v-if="!isValid" :id="inputErrorId" role="status" class="text-error m3-body-small">
      {{ !validHour ? `Enter an hour from ${minimumHour} to ${maximumHour}.` : 'Enter a minute from 0 to 59.' }}
    </p>

    <div
      v-if="mode !== 'input' || visualMode || $slots.actions"
      :data-slot="$slots.actions ? 'time-picker-actions' : undefined"
      class="flex items-center justify-between gap-2"
      :class="mode === 'scroll' && !$slots.actions && 'absolute end-0 top-24'"
    >
      <IconButton
        v-if="mode !== 'input' || visualMode"
        variant="standard"
        :disabled="disabled"
        v-bind="toggleAttrs"
        @click="toggleMode"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="mode !== 'input'" d="M3 5h18v14H3zM7 9h.01M11 9h.01M15 9h.01M19 9h.01M7 12h.01M11 12h.01M15 12h.01M19 12h.01M8 16h8" />
          <path v-else-if="visualMode === 'scroll'" d="M6 8l3-3 3 3M9 5v14m3-3 3 3 3-3m-3 3V5" />
          <template v-else>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </template>
        </svg>
      </IconButton>
      <slot name="actions" />
    </div>
  </div>
</template>
