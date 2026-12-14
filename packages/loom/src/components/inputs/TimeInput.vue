<script setup lang="ts">
import { DialogTrigger, IconButton, TextField, TimePickerDialog } from '@southneuhof/loom-m3-vue'
import { computed, nextTick, ref } from 'vue'
import { useFrameworkUiDefaults } from '../../defaults/uiDefaults'
import Icon from '../base/Icon.vue'
import BaseInput from './BaseInput.vue'
import { commonProps } from './commonprops'
import { datepickerTeleportProp } from './datepickerPopup'
import { formatTimeValue, parseTimeValue, serializeLocalDate } from './dateInput.utils'
import { useFieldAttrs } from './useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  placeholder: String,
  locale: String,
  defaultToCurrent: Boolean,
  teleport: datepickerTeleportProp,
  ...commonProps,
})

const uiDefaults = useFrameworkUiDefaults()
const { fieldProps } = useFieldAttrs(props)
const emit = defineEmits<{ 'validation:touch': [] }>()
const modelValue = defineModel<string>()
const open = ref(false)
const time = computed(() => modelValue.value ? formatTimeValue(parseTimeValue(modelValue.value)) : undefined)

if (!modelValue.value && props.defaultToCurrent) modelValue.value = serializeLocalDate(new Date(), 'HH:mm:ss')

function updateOpen(value: boolean) {
  const closing = open.value && !value
  open.value = value
  if (closing) void nextTick(() => emit('validation:touch'))
}

function handleFocusOut(event: FocusEvent) {
  if (open.value) return
  if (event.currentTarget instanceof HTMLElement && event.relatedTarget instanceof Node
    && event.currentTarget.contains(event.relatedTarget)) return
  emit('validation:touch')
}
</script>

<template>
  <BaseInput v-bind="fieldProps()" v-slot="{ controlBindings }">
    <div @focusout.stop="handleFocusOut">
      <TimePickerDialog
        :open="open"
        :model-value="time"
        :locale="locale ?? uiDefaults.locale"
        :teleport="teleport"
        @update:open="updateOpen"
        @update:model-value="modelValue = $event ?? ''"
      >
        <template #trigger>
          <TextField
            v-bind="{
              ...controlBindings,
              inputmode: 'none',
              'aria-haspopup': controlBindings.disabled ? undefined : 'dialog',
              'aria-expanded': open,
            }"
            :model-value="time ?? ''"
            :placeholder="placeholder ?? uiDefaults.timePlaceholder"
            :error="Boolean(error)"
            readonly
            @click="!controlBindings.disabled && updateOpen(true)"
            @keydown.enter.prevent="!controlBindings.disabled && updateOpen(true)"
            @keydown.space.prevent="!controlBindings.disabled && updateOpen(true)"
          >
            <template #trailing>
              <DialogTrigger as-child>
                <IconButton variant="standard" size="sm" :disabled="controlBindings.disabled" ariaLabel="Choose time">
                  <Icon name="time" />
                </IconButton>
              </DialogTrigger>
            </template>
          </TextField>
        </template>
      </TimePickerDialog>
    </div>
  </BaseInput>
</template>
