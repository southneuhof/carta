<script setup lang="ts">
import { getLocalTimeZone } from '@internationalized/date'
import { PopoverAnchor, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { computed, h, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, useSlots, watch } from 'vue'
import { cn } from '../../lib/cn'
import { Button } from '../button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../dialog'
import { IconButton } from '../icon-button'
import { TextField } from '../text-field'
import DatePickerCalendar from './DatePickerCalendar.vue'
import {
  type DatePickerOptions, type DatePickerValue, type DateSelection, dateFieldValue,
  readDate, weekOf, withinBounds,
} from './calendar'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DatePickerOptions & { selection: DateSelection }>(), {
  mode: 'inline',
  locale: 'en-US',
  teleport: true,
  confirmDocked: true,
})
const modelValue = defineModel<DatePickerValue | undefined>()
const emit = defineEmits<{ blur: [event: FocusEvent]; invalid: [invalid: boolean] }>()
const attrs = useAttrs()
const slots = useSlots()
const fieldScope = ref<HTMLElement>()
const popupScope = ref<HTMLElement>()
const open = ref(false)
const compact = ref(false)
const keepFieldFocus = ref(false)
const keyboard = ref(false)
const pending = ref(false)
const draft = shallowRef<DatePickerValue>()
const focused = ref(false)
const dirty = ref(false)
const fieldInvalid = ref(false)
const fieldText = ref('')
const manualStart = ref('')
const manualEnd = ref('')
const supportingId = useId()
const isDate = computed(() => props.selection === 'date')
const isModal = computed(() => props.mode === 'modal' || props.mode === 'modal-input')
const needsConfirmation = computed(() => isModal.value || (props.mode === 'docked' && props.confirmDocked))
const fullscreen = computed(() => compact.value && props.mode === 'modal')
const label = computed(() => props.label ?? (isDate.value ? 'Select date' : 'Select date range'))
const placeholder = computed(() => props.placeholder ?? (isDate.value ? 'YYYY-MM-DD' : 'YYYY-MM-DD – YYYY-MM-DD'))
const min = computed(() => readDate(props.minValue))
const max = computed(() => readDate(props.maxValue))
const invalid = computed(() => fieldInvalid.value || props.error || Boolean(props.errorText) || Boolean(attrs['aria-invalid'] && attrs['aria-invalid'] !== 'false'))
const supporting = computed(() => props.errorText || props.supportingText)
const fieldValue = computed(() => focused.value || dirty.value ? fieldText.value : props.displayValue ?? dateFieldValue(modelValue.value))
const portalTarget = computed(() => typeof props.teleport === 'boolean' ? undefined : props.teleport)
const manualValue = computed(() => parseEntry(manualStart.value, manualEnd.value))
const candidate = computed(() => {
  if (keyboard.value) return manualValue.value
  if (pending.value || !draft.value) return
  return Array.isArray(draft.value) ? parseEntry(...draft.value) : parseEntry(draft.value)
})
const summary = computed(() => formatSummary(draft.value))

const Calendar = () => h(DatePickerCalendar, {
  ...(props.mode === 'inline' ? pressableAttributes() : {}),
  modelValue: needsConfirmation.value ? draft.value : modelValue.value,
  selection: props.selection,
  min: min.value,
  max: max.value,
  locale: props.locale,
  label: label.value,
  disabled: Boolean(props.disabled),
  docked: props.mode === 'docked',
  multiMonth: props.selection === 'range' && isModal.value,
  fullscreen: fullscreen.value,
  'aria-describedby': props.mode === 'inline'
    ? [attrs['aria-describedby'], supporting.value && supportingId].filter(Boolean).join(' ') || undefined
    : undefined,
  'aria-invalid': invalid.value || undefined,
  id: props.mode === 'inline' ? props.id : undefined,
  onSelect: select,
  onPending: value => { pending.value = value },
}, {
  ...(slots['prev-icon'] ? { 'prev-icon': slots['prev-icon'] } : {}),
  ...(slots['next-icon'] ? { 'next-icon': slots['next-icon'] } : {}),
})

let viewport: MediaQueryList | undefined

function updateViewport() {
  compact.value = Boolean(viewport?.matches)
}

onMounted(() => {
  if (typeof window.matchMedia !== 'function') return
  viewport = window.matchMedia('(max-width: 599px)')
  updateViewport()
  viewport.addEventListener('change', updateViewport)
})

onBeforeUnmount(() => viewport?.removeEventListener('change', updateViewport))

const CalendarIcon = () => h('svg', {
  viewBox: '0 0 24 24',
  fill: 'currentColor',
  'aria-hidden': true,
  'data-slot': 'date-picker-calendar-icon',
}, [
  h('path', { d: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V6c0-1.1-.9-2-2-2Zm0 16H5V9h14v11ZM5 7V6h14v1H5Z' }),
])

watch(modelValue, value => {
  if (!focused.value || !dirty.value) {
    fieldText.value = dateFieldValue(value)
    dirty.value = false
    fieldInvalid.value = false
  }
})

function pressableAttributes() {
  const { class: _class, style: _style, ...bound } = attrs
  return bound
}

function formatSummary(value: DatePickerValue | undefined) {
  if (!value) return isDate.value ? 'Choose date' : 'Start date – End date'
  const formatter = new Intl.DateTimeFormat(props.locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  const format = (entry: string) => {
    const date = readDate(entry)
    return date ? formatter.format(date.toDate(getLocalTimeZone())) : entry
  }
  return Array.isArray(value) ? value.map(format).join(' – ') : format(value)
}

function parseEntry(first: string, last?: string): DatePickerValue | undefined {
  const start = readDate(first.trim())
  if (!start || !withinBounds(start, min.value, max.value)) return
  if (isDate.value) return start.toString()
  if (props.selection === 'week' && !last?.trim()) {
    const week = weekOf(start, props.locale)
    const weekStart = readDate(week[0])
    const weekEnd = readDate(week[1])
    if (weekStart && weekEnd && withinBounds(weekStart, min.value, max.value) && withinBounds(weekEnd, min.value, max.value)) return week
    return
  }
  const end = readDate(last?.trim())
  if (!end || end.compare(start) < 0 || !withinBounds(end, min.value, max.value)) return
  if (props.selection === 'week') {
    const week = weekOf(start, props.locale)
    return week[0] === start.toString() && week[1] === end.toString() ? week : undefined
  }
  return [start.toString(), end.toString()]
}

function onFieldFocus() {
  if (!dirty.value) fieldText.value = dateFieldValue(modelValue.value)
  focused.value = true
}

function onFieldInput(text: string) {
  dirty.value = true
  fieldText.value = text
  const fields = text.split(/\s*[–—]\s*|\s+-\s+/)
  const [first = '', last] = fields
  const value = fields.length <= (isDate.value ? 1 : 2) ? parseEntry(first, last) : undefined
  fieldInvalid.value = Boolean(text.trim() && !value)
  emit('invalid', fieldInvalid.value)
  if (!fieldInvalid.value) {
    if (props.mode === 'docked' && props.confirmDocked) draft.value = value
    if (dateFieldValue(value) !== dateFieldValue(modelValue.value)) modelValue.value = value
  }
}

function onFieldBlur() {
  focused.value = false
  if (!fieldInvalid.value) dirty.value = false
}

function onFieldKeydown(event: KeyboardEvent) {
  if (event.altKey && event.key === 'ArrowDown') {
    event.preventDefault()
    keepFieldFocus.value = false
    onOpenChange(true)
  }
}

function openFromField() {
  if (open.value) return
  keepFieldFocus.value = true
  onOpenChange(true)
}

function onOpenAutoFocus(event: Event) {
  if (keepFieldFocus.value) event.preventDefault()
}

function onCloseAutoFocus(event: Event) {
  if (focused.value) event.preventDefault()
  keepFieldFocus.value = false
}

function onInteractOutside(event: Event) {
  if (event.target instanceof Node && fieldScope.value?.contains(event.target)) event.preventDefault()
}

function onFocusOut(event: FocusEvent) {
  const target = event.relatedTarget
  if (target instanceof Node && (fieldScope.value?.contains(target) || popupScope.value?.contains(target))) return
  if (open.value && isModal.value && fieldScope.value?.contains(event.target instanceof Node ? event.target : null)) return
  emit('blur', event)
}

function syncManual() {
  manualStart.value = Array.isArray(draft.value) ? draft.value[0] : draft.value ?? ''
  manualEnd.value = Array.isArray(draft.value) ? draft.value[1] : ''
}

function onOpenChange(next: boolean) {
  if (next && !open.value) {
    draft.value = modelValue.value
    pending.value = false
    keyboard.value = props.mode === 'modal-input'
    syncManual()
  }
  open.value = next
}

function select(value: DatePickerValue) {
  if (needsConfirmation.value) {
    draft.value = value
    if (isModal.value) syncManual()
    return
  }
  modelValue.value = value
  focused.value = false
  dirty.value = false
  fieldInvalid.value = false
  fieldText.value = dateFieldValue(value)
  emit('invalid', false)
  onOpenChange(false)
}

function switchInput() {
  if (keyboard.value && manualValue.value) draft.value = manualValue.value
  if (!keyboard.value) syncManual()
  pending.value = false
  keyboard.value = !keyboard.value
}

function confirm() {
  if (!candidate.value) return
  modelValue.value = candidate.value
  fieldInvalid.value = false
  dirty.value = false
  fieldText.value = dateFieldValue(candidate.value)
  emit('invalid', false)
  onOpenChange(false)
}
</script>

<template>
  <div
    ref="fieldScope"
    data-slot="date-picker"
    :data-mode="mode"
    :data-selection="selection"
    :class="cn('grid max-w-full gap-1', mode === 'inline' ? 'w-82' : 'w-full', props.class)"
    :style="attrs.style"
    @focusout="onFocusOut"
  >
    <input v-if="name" type="hidden" :name="name" :value="dateFieldValue(modelValue)" :disabled="disabled">
    <PopoverRoot v-if="mode === 'docked'" :open="open" @update:open="onOpenChange">
      <PopoverAnchor as-child>
        <div>
          <TextField
            v-bind="{
              'aria-label': props.label ? undefined : label,
              ...pressableAttributes(),
              onFocus: onFieldFocus,
              onBlur: onFieldBlur,
              onKeydown: onFieldKeydown,
              onClick: openFromField,
            }"
            :id="id"
            :model-value="fieldValue"
            :label="props.label"
            :placeholder="placeholder"
            :disabled="disabled"
            :required="required"
            :error="invalid"
            :supporting-text="supportingText"
            :error-text="errorText || (fieldInvalid ? (isDate ? 'Enter a valid date.' : 'Enter a valid date range.') : undefined)"
            autocomplete="off"
            @update:model-value="onFieldInput"
          >
            <template #trailing>
              <PopoverTrigger as-child>
                <IconButton :ariaLabel="label" :disabled="disabled" size="xs">
                  <slot name="calendar-icon"><CalendarIcon /></slot>
                </IconButton>
              </PopoverTrigger>
            </template>
          </TextField>
        </div>
      </PopoverAnchor>
      <PopoverPortal :to="portalTarget" :disabled="teleport === false">
        <PopoverContent
          v-bind="{ 'aria-label': label }"
          side="bottom"
          align="start"
          :side-offset="4"
          :collision-padding="8"
          data-slot="date-picker-surface"
          class="z-50 w-82 max-w-[calc(100vw-1rem)] rounded-m3-lg bg-surface-container-high p-3 shadow-elevation-2 outline-none m3-menu-motion"
          @open-auto-focus="onOpenAutoFocus"
          @close-auto-focus="onCloseAutoFocus"
          @interact-outside="onInteractOutside"
        >
          <div ref="popupScope" @focusout="onFocusOut">
            <Calendar />
            <div v-if="confirmDocked" class="mt-2 flex justify-end gap-2">
              <Button variant="text" data-slot="date-picker-cancel" @click="onOpenChange(false)">Cancel</Button>
              <Button variant="text" data-slot="date-picker-confirm" :disabled="!candidate" @click="confirm">OK</Button>
            </div>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
    <Dialog v-else-if="isModal" :open="open" @update:open="onOpenChange">
      <DialogTrigger
        v-bind="{
          ...pressableAttributes(),
          id,
          disabled,
          'aria-label': `${label}, ${props.displayValue ?? (dateFieldValue(modelValue) || placeholder)}`,
          'aria-invalid': invalid || undefined,
          'aria-required': required || undefined,
          'aria-describedby': [attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined,
        }"
        data-slot="date-picker-trigger"
        :class="cn(
          'relative flex h-14 w-full min-w-0 items-center justify-between gap-3 rounded-m3-xs border px-4 text-start m3-body-large m3-state-layer m3-focus-ring enabled:cursor-pointer disabled:opacity-38 [&>svg]:size-6 [&>svg]:shrink-0',
          invalid ? 'border-error' : 'border-outline',
        )"
      >
        <span
          v-if="props.label"
          data-slot="date-picker-label"
          :class="cn('absolute -top-2 start-3 bg-surface px-1 m3-body-small', invalid ? 'text-error' : 'text-on-surface-variant')"
        >{{ props.label }}</span>
        <span data-slot="date-picker-value" :class="cn('truncate', modelValue ? 'text-on-surface' : 'text-on-surface-variant')">{{ props.displayValue ?? (dateFieldValue(modelValue) || placeholder) }}</span>
        <slot name="calendar-icon"><CalendarIcon /></slot>
      </DialogTrigger>
      <DialogContent
        :teleport="teleport"
        :variant="fullscreen ? 'fullscreen' : 'basic'"
        :show-close="fullscreen"
        data-slot="date-picker-surface"
        v-bind="{ 'aria-describedby': undefined }"
        :class="cn(
          'min-w-0 gap-3',
          fullscreen ? 'p-6' : 'w-[calc(100vw-1rem)] sm:w-82',
          !fullscreen && !isDate && 'sm:w-96',
        )"
      >
        <DialogHeader class="gap-2">
          <DialogTitle class="m3-label-large">{{ label }}</DialogTitle>
          <div class="flex items-center justify-between gap-2">
            <p class="min-w-0 m3-headline-small">{{ summary }}</p>
            <IconButton :ariaLabel="keyboard ? 'Switch to calendar' : 'Switch to text input'" size="xs" @click="switchInput">
              <CalendarIcon v-if="keyboard" />
              <svg v-else viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.04a.996.996 0 0 0 0-1.41l-2.51-2.51a.996.996 0 0 0-1.41 0L14.96 5.12l3.75 3.75 2-2.66Z" /></svg>
            </IconButton>
          </div>
        </DialogHeader>
        <div v-if="keyboard" class="grid gap-3 border-t border-outline-variant pt-4" @keydown.enter.prevent.stop="confirm">
          <TextField
            v-model="manualStart"
            :label="isDate ? 'Date' : 'Start date'"
            placeholder="YYYY-MM-DD"
            autocomplete="off"
            :error="Boolean(manualStart && !readDate(manualStart))"
          />
          <TextField
            v-if="!isDate && selection !== 'week'"
            v-model="manualEnd"
            label="End date"
            placeholder="YYYY-MM-DD"
            autocomplete="off"
            :error="Boolean(manualStart && manualEnd && !manualValue)"
            :error-text="manualStart && manualEnd && !manualValue ? 'Enter a valid date range.' : undefined"
          />
          <p v-if="isDate && manualStart && readDate(manualStart) && !manualValue" class="m3-body-small text-error" role="status">Choose a date within the allowed range.</p>
        </div>
        <div v-else class="border-t border-outline-variant">
          <Calendar />
        </div>
        <DialogFooter class="w-full">
          <Button variant="text" data-slot="date-picker-cancel" @click="onOpenChange(false)">Cancel</Button>
          <Button variant="text" data-slot="date-picker-confirm" :disabled="!candidate" @click="confirm">{{ fullscreen && !isDate ? 'Save' : 'OK' }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <div v-else class="rounded-m3-xl bg-surface-container-high p-3">
      <Calendar />
    </div>
    <p
      v-if="mode !== 'docked' && supporting"
      :id="supportingId"
      data-slot="date-picker-supporting"
      :class="cn('px-4 m3-body-small', invalid ? 'text-error' : 'text-on-surface-variant')"
    >{{ supporting }}</p>
  </div>
</template>
