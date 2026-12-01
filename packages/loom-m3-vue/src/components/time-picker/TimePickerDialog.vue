<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { TimePickerMode } from './TimePicker.vue'

export interface TimePickerDialogProps {
  mode?: TimePickerMode
  label?: string
  hourCycle?: 12 | 24
  locale?: string
  orientation?: 'vertical' | 'horizontal'
  teleport?: boolean | string | HTMLElement
  disabled?: boolean
  cancelLabel?: string
  confirmLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { normalizeTime } from '@southneuhof/loom-m3-core/time-picker'
import { ref, watch } from 'vue'
import { Button } from '../button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '../dialog'
import TimePicker from './TimePicker.vue'

const props = withDefaults(defineProps<TimePickerDialogProps>(), {
  mode: 'dial',
  label: 'Select time',
  cancelLabel: 'Cancel',
  confirmLabel: 'OK',
  teleport: true,
})
const modelValue = defineModel<string>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ cancel: []; confirm: [value: string] }>()
const draft = ref(normalizeTime())
const valid = ref(true)
const activeMode = ref<TimePickerMode>(props.mode)

watch(open, (next) => {
  if (!next) return
  draft.value = normalizeTime(modelValue.value)
  activeMode.value = props.mode
  valid.value = true
}, { immediate: true })

function updateOpen(next: boolean) {
  if (!next && open.value) emit('cancel')
  open.value = next
}

function confirm() {
  if (!valid.value || props.disabled) return
  modelValue.value = draft.value
  emit('confirm', draft.value)
  open.value = false
}
</script>

<template>
  <Dialog :open="open" @update:open="updateOpen">
    <slot name="trigger" />
    <DialogContent
      data-picker="time"
      v-bind="{ 'aria-describedby': undefined }"
      :teleport="teleport"
      :class="props.class"
    >
      <DialogTitle class="sr-only">{{ label }}</DialogTitle>
      <TimePicker
        :model-value="draft"
        v-model:mode="activeMode"
        :locale="locale"
        :hour-cycle="hourCycle"
        :orientation="orientation"
        :disabled="disabled"
        @update:model-value="value => { if (value !== undefined) draft = value }"
        @update:valid="valid = $event"
      >
        <template #actions>
          <DialogFooter>
            <Button variant="text" @click="updateOpen(false)">{{ cancelLabel }}</Button>
            <Button variant="text" :disabled="!valid || disabled" @click="confirm">{{ confirmLabel }}</Button>
          </DialogFooter>
        </template>
      </TimePicker>
    </DialogContent>
  </Dialog>
</template>
