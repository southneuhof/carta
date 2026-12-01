<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, useSlots, watch } from 'vue'
import { dateFieldValue, formatDatePickerSummary, parseDatePickerInput, requiresDatePickerConfirmation } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Button } from '../button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../dialog'
import { IconButton } from '../icon-button'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '../popover'
import { TextField } from '../text-field'
import DatePickerCalendar from './DatePickerCalendar.vue'
import {
  type DatePickerOptions, type DatePickerValue, type DateSelection, readDate,
} from './calendar'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DatePickerOptions & { selection: DateSelection }>(), {
  mode: 'inline',
  locale: 'en-US',
  teleport: true,
  confirmDocked: undefined,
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
const outsideAnchor = [`[data-date-picker-anchor="${supportingId}"]`]
const isDate = computed(() => props.selection === 'date')
const isModal = computed(() => props.mode === 'modal' || props.mode === 'modal-input')
const needsConfirmation = computed(() => requiresDatePickerConfirmation(props))
const fullscreen = computed(() => compact.value && props.mode === 'modal')
const label = computed(() => props.label ?? (isDate.value ? 'Select date' : 'Select date range'))
const placeholder = computed(() => props.placeholder ?? (isDate.value ? 'YYYY-MM-DD' : 'YYYY-MM-DD – YYYY-MM-DD'))
const min = computed(() => readDate(props.minValue))
const max = computed(() => readDate(props.maxValue))
const invalid = computed(() => fieldInvalid.value || props.error || Boolean(props.errorText) || Boolean(attrs['aria-invalid'] && attrs['aria-invalid'] !== 'false'))
const supporting = computed(() => props.errorText || props.supportingText)
const fieldValue = computed(() => focused.value || dirty.value ? fieldText.value : props.displayValue ?? dateFieldValue(modelValue.value))
const manualValue = computed(() => parseEntry(manualStart.value, manualEnd.value))
const candidate = computed(() => {
  if (keyboard.value) return manualValue.value
  if (pending.value || !draft.value) return
  return Array.isArray(draft.value) ? parseEntry(...draft.value) : parseEntry(draft.value)
})
const summary = computed(() => formatDatePickerSummary(draft.value, props.selection, props.locale))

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

function parseField(text: string) {
  return parseDatePickerInput(text, {
    selection: props.selection,
    locale: props.locale,
    min: min.value?.toString(),
    max: max.value?.toString(),
  }) ?? undefined
}

function parseEntry(first: string, last?: string) {
  return parseField(last?.trim() ? `${first} – ${last}` : first)
}

function onFieldFocus() {
  if (!dirty.value) fieldText.value = dateFieldValue(modelValue.value)
  focused.value = true
}

function onFieldInput(text: string) {
  dirty.value = true
  fieldText.value = text
  const value = parseField(text)
  fieldInvalid.value = Boolean(text.trim() && !value)
  emit('invalid', fieldInvalid.value)
  if (!fieldInvalid.value) {
    if (needsConfirmation.value) draft.value = value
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
  if (!next) keepFieldFocus.value = false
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

useRipple()
</script>

<template>
  <div
    ref="fieldScope"
    data-slot="date-picker"
    :data-mode="mode"
    :data-selection="selection"
    :data-invalid="invalid || undefined"
    :class="cn(props.class)"
    :style="attrs.style"
    @focusout="onFocusOut"
  >
    <input v-if="name" type="hidden" :name="name" :value="dateFieldValue(modelValue)" :disabled="disabled">
    <Popover v-if="mode === 'docked'" :open="open" @update:open="onOpenChange">
      <PopoverAnchor as-child>
        <div :data-date-picker-anchor="supportingId">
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
      <PopoverContent
        v-bind="{ 'aria-label': label }"
        side="bottom"
        align="start"
        :side-offset="4"
        :collision-padding="8"
        :teleport="teleport"
        :preserve-outside-interaction="outsideAnchor"
        :auto-focus-on-open="!keepFieldFocus"
        :restore-focus-on-close="!focused"
        data-picker="date"
        data-mode="docked"
      >
        <div ref="popupScope" @focusout="onFocusOut">
          <Calendar />
          <div v-if="needsConfirmation" data-slot="date-picker-actions">
            <Button variant="text" data-date-cancel @click="onOpenChange(false)">Cancel</Button>
            <Button variant="text" data-date-confirm :disabled="!candidate" @click="confirm">OK</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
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
        data-m3-action="date-picker-trigger"
      >
        <span
          v-if="props.label"
          data-slot="date-picker-label"
        >{{ props.label }}</span>
        <span data-slot="date-picker-value" :data-placeholder="!props.displayValue && !modelValue ? '' : undefined">{{ props.displayValue ?? (dateFieldValue(modelValue) || placeholder) }}</span>
        <slot name="calendar-icon"><CalendarIcon /></slot>
      </DialogTrigger>
      <DialogContent
        :teleport="teleport"
        :variant="fullscreen ? 'fullscreen' : 'basic'"
        :show-close="fullscreen"
        data-picker="date"
        :data-mode="mode"
        :data-selection="selection"
        v-bind="{ 'aria-describedby': undefined }"
      >
        <DialogHeader>
          <DialogTitle>{{ label }}</DialogTitle>
          <div data-date-header-row>
            <p data-date-summary>{{ summary }}</p>
            <IconButton :ariaLabel="keyboard ? 'Switch to calendar' : 'Switch to text input'" size="xs" @click="switchInput">
              <CalendarIcon v-if="keyboard" />
              <svg v-else viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.04a.996.996 0 0 0 0-1.41l-2.51-2.51a.996.996 0 0 0-1.41 0L14.96 5.12l3.75 3.75 2-2.66Z" /></svg>
            </IconButton>
          </div>
        </DialogHeader>
        <div v-if="keyboard" data-date-input-panel @keydown.enter.prevent.stop="confirm">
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
          <p v-if="isDate && manualStart && readDate(manualStart) && !manualValue" data-date-validation role="status">Choose a date within the allowed range.</p>
        </div>
        <div v-else data-date-calendar-panel>
          <Calendar />
        </div>
        <DialogFooter>
          <Button variant="text" data-date-cancel @click="onOpenChange(false)">Cancel</Button>
          <Button variant="text" data-date-confirm :disabled="!candidate" @click="confirm">
            {{ fullscreen && !isDate ? 'Save' : 'OK' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Calendar v-else />
    <p
      v-if="mode !== 'docked' && supporting"
      :id="supportingId"
      data-slot="date-picker-supporting"
    >{{ supporting }}</p>
  </div>
</template>
