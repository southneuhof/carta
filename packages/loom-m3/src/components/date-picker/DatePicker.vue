<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface DatePickerProps {
  mode?: 'inline' | 'modal'
  label?: string
  placeholder?: string
  minValue?: string
  maxValue?: string
  locale?: string
  disabled?: boolean
  error?: boolean
  supportingText?: string
  errorText?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date'
import {
  CalendarCell, CalendarCellTrigger, CalendarGrid, CalendarGridBody, CalendarGridHead,
  CalendarGridRow, CalendarHeadCell, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrev,
  CalendarRoot, DialogTrigger, type DateValue,
} from 'reka-ui'
import { computed, ref, shallowRef, useId } from 'vue'
import { cn } from '../../lib/cn'
import { Button } from '../button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '../dialog'

const props = withDefaults(defineProps<DatePickerProps>(), {
  mode: 'inline',
  placeholder: 'YYYY-MM-DD',
  locale: 'en-US',
})
const modelValue = defineModel<string | undefined>({ default: undefined })
const open = ref(false)
const draft = shallowRef<DateValue | null>(null)
const value = computed(() => readDate(modelValue.value))
const min = computed(() => readDate(props.minValue))
const max = computed(() => readDate(props.maxValue))
const selected = computed(() => props.mode === 'modal' ? draft.value : value.value)
const defaultDay = computed(() => {
  const day = selected.value ?? today(getLocalTimeZone())
  if (min.value && day.compare(min.value) < 0) return min.value
  if (max.value && day.compare(max.value) > 0) return max.value
  return day
})
const invalid = computed(() => props.error || Boolean(props.errorText))
const supporting = computed(() => invalid.value ? props.errorText || props.supportingText : props.supportingText)
const supportingId = useId()
const monthButton = 'inline-flex size-10 items-center justify-center rounded-full m3-state-layer m3-focus-ring cursor-pointer disabled:cursor-default disabled:opacity-38 [&>svg]:size-6'

function readDate(date?: string): CalendarDate | null {
  if (!date) return null
  try {
    return parseDate(date)
  } catch {
    return null
  }
}

function onOpenChange(next: boolean) {
  if (next) draft.value = value.value
  open.value = next
}

function selectDate(date: DateValue | undefined) {
  if (props.mode === 'modal') draft.value = date ?? null
  else modelValue.value = date?.toString()
}

function confirm() {
  modelValue.value = draft.value?.toString()
  open.value = false
}
</script>

<template>
  <div data-slot="date-picker" :data-mode="mode" :class="cn('grid w-fit max-w-full gap-1', props.class)">
    <Dialog :open="open" @update:open="onOpenChange">
      <DialogTrigger
        v-if="mode === 'modal'"
        v-bind="{
          disabled,
          'aria-label': `${label || 'Choose date'}, ${value?.toString() ?? placeholder}`,
          'aria-invalid': invalid || undefined,
          'aria-describedby': supporting ? supportingId : undefined,
        }"
        data-slot="date-picker-trigger"
        :class="cn(
          'relative flex h-14 w-64 max-w-full items-center justify-between gap-3 rounded-m3-xs border px-4 text-start m3-body-large m3-state-layer m3-focus-ring enabled:cursor-pointer disabled:opacity-38 [&>svg]:size-6 [&>svg]:shrink-0',
          invalid ? 'border-error' : 'border-outline',
        )"
      >
        <span
          v-if="label"
          data-slot="date-picker-label"
          :class="cn('absolute -top-2 start-3 bg-surface px-1 m3-body-small', invalid ? 'text-error' : 'text-on-surface-variant')"
        >{{ label }}</span>
        <span data-slot="date-picker-value" :class="value ? 'text-on-surface' : 'text-on-surface-variant'">{{ value?.toString() ?? placeholder }}</span>
        <slot name="calendar-icon">
          <svg data-slot="date-picker-calendar-icon" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-40q0-17 11.5-28.5T280-880q17 0 28.5 11.5T320-840v40h320v-40q0-17 11.5-28.5T680-880q17 0 28.5 11.5T720-840v40h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Z" /></svg>
        </slot>
      </DialogTrigger>
      <component
        :is="mode === 'modal' ? DialogContent : 'div'"
        data-slot="date-picker-surface"
        :class="mode === 'modal' ? 'w-[calc(100vw-1rem)] min-w-0 max-w-96 items-center p-4 sm:p-6' : 'contents'"
        :aria-describedby="undefined"
      >
        <DialogTitle v-if="mode === 'modal'" class="w-full">{{ label || 'Select date' }}</DialogTitle>
        <CalendarRoot
          v-slot="{ grid, weekDays }"
          :model-value="selected"
          :default-placeholder="defaultDay"
          :min-value="min ?? undefined"
          :max-value="max ?? undefined"
          :locale="locale"
          :calendar-label="label"
          :disabled="disabled"
          v-bind="{
            'aria-describedby': mode === 'inline' && supporting ? supportingId : undefined,
            'aria-invalid': invalid || undefined,
          }"
          prevent-deselect
          data-slot="date-picker-calendar"
          class="w-82 max-w-full rounded-m3-xl bg-surface-container-high p-4 text-on-surface"
          @update:model-value="selectDate"
        >
          <CalendarHeader data-slot="date-picker-calendar-header" class="mb-2 flex items-center justify-between gap-1">
            <CalendarPrev data-slot="date-picker-prev" :class="monthButton">
              <slot name="prev-icon">
                <svg data-slot="date-picker-prev-icon" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="m432-480 156 156q11 11 11 28t-11 28q-11 11-28 11t-28-11L348-452q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l184-184q11-11 28-11t28 11q11 11 11 28t-11 28L432-480Z" /></svg>
              </slot>
            </CalendarPrev>
            <CalendarHeading data-slot="date-picker-heading" class="m3-title-medium text-center" />
            <CalendarNext data-slot="date-picker-next" :class="monthButton">
              <slot name="next-icon">
                <svg data-slot="date-picker-next-icon" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M504-480 348-636q-11-11-11-28t11-28q11-11 28-11t28 11l184 184q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L404-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l156-156Z" /></svg>
              </slot>
            </CalendarNext>
          </CalendarHeader>
          <CalendarGrid v-for="month in grid" :key="month.value.toString()" data-slot="date-picker-grid" class="w-full table-fixed">
            <CalendarGridHead data-slot="date-picker-grid-head">
              <CalendarGridRow data-slot="date-picker-weekdays">
                <CalendarHeadCell
                  v-for="(day, index) in weekDays"
                  :key="index"
                  v-bind="{ scope: 'col' }"
                  data-slot="date-picker-weekday"
                  class="h-10 m3-label-medium text-on-surface-variant"
                >{{ day }}</CalendarHeadCell>
              </CalendarGridRow>
            </CalendarGridHead>
            <CalendarGridBody data-slot="date-picker-grid-body">
              <CalendarGridRow v-for="week in month.rows" :key="week[0]?.toString()" data-slot="date-picker-week">
                <CalendarCell
                  v-for="day in week"
                  :key="day.toString()"
                  :date="day"
                  data-slot="date-picker-grid-cell"
                  class="text-center"
                >
                  <CalendarCellTrigger
                    as="button"
                    v-bind="{ type: 'button' }"
                    :day="day"
                    :month="month.value"
                    data-slot="date-picker-cell"
                    class="inline-grid aspect-square w-10 max-w-full place-items-center rounded-full m3-body-medium m3-state-layer m3-focus-ring cursor-pointer data-[today]:border data-[today]:border-primary data-[today]:text-primary data-[selected]:bg-primary data-[selected]:text-on-primary data-[selected]:data-[today]:text-on-primary data-[outside-view]:opacity-38 data-[disabled]:pointer-events-none data-[disabled]:opacity-38"
                  />
                </CalendarCell>
              </CalendarGridRow>
            </CalendarGridBody>
          </CalendarGrid>
        </CalendarRoot>
        <DialogFooter v-if="mode === 'modal'" class="w-full">
          <Button variant="text" data-slot="date-picker-cancel" @click="onOpenChange(false)">Cancel</Button>
          <Button variant="text" data-slot="date-picker-confirm" @click="confirm">OK</Button>
        </DialogFooter>
      </component>
    </Dialog>
    <p
      v-if="supporting"
      :id="supportingId"
      data-slot="date-picker-supporting"
      :class="cn('px-4 m3-body-small', invalid ? 'text-error' : 'text-on-surface-variant')"
    >{{ supporting }}</p>
  </div>
</template>
