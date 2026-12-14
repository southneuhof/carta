<script setup lang="ts">
import Datepicker from '@vuepic/vue-datepicker'
import { computed } from 'vue'
import { useFrameworkUi } from '../../adapters/projectAdapters'
import { useFrameworkUiDefaults } from '../../defaults/uiDefaults'
import Icon from '../base/Icon.vue'
import BaseInput from './BaseInput.vue'
import { commonProps } from './commonprops'
import { parseLocalDate, serializeLocalDate } from './dateInput.utils'
import DatepickerControlInput from './DatepickerControlInput.vue'
import { datepickerInputBindings, datepickerPopupClass, datepickerPopupConfig, datepickerTeleportProp, useDatepickerBlur } from './datepickerPopup'
import { useFieldAttrs } from './useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  locale: String,
  inline: Boolean,
  defaultToCurrent: Boolean,
  placeholder: String,
  minDate: String,
  teleport: datepickerTeleportProp,
  ...commonProps,
})

const ui = useFrameworkUi()
const uiDefaults = useFrameworkUiDefaults()
const { fieldProps } = useFieldAttrs(props)
const emit = defineEmits<{ (event: 'validation:touch'): void }>()
const modelValue = defineModel<string | null>()

type Month = { month: number | string; year: number | string }

const { markModelUpdated, handleBlur } = useDatepickerBlur(() => emit('validation:touch'))

if (!modelValue.value && props.defaultToCurrent) {
  const today = new Date()
  today.setDate(1)
  modelValue.value = serializeLocalDate(today)
}

const internalValue = computed<Month | null>({
  get() {
    const date = parseLocalDate(modelValue.value)
    return date ? { month: date.getMonth(), year: date.getFullYear() } : null
  },
  set(month) {
    const date = month ? new Date(2000, 0, 1) : undefined
    if (date && month) date.setFullYear(Number(month.year), Number(month.month), 1)
    modelValue.value = serializeLocalDate(date) ?? null
  },
})
const displayFormatter = (date: Date) => date.toLocaleDateString(props.locale ?? uiDefaults.locale, { year: 'numeric', month: 'long' })
</script>

<template>
  <BaseInput v-bind="fieldProps()" v-slot="{ controlBindings }">
    <Datepicker
      v-model="internalValue"
      :disabled="controlBindings.disabled"
      :required="controlBindings.required"
      :min-date="props.minDate"
      :placeholder="props.placeholder"
      month-picker
      :inline="inline"
      :format="displayFormatter"
      :dark="ui.colorPreference().value === 'dark'"
      :teleport="teleport"
      :config="datepickerPopupConfig"
      :class="datepickerPopupClass"
      @focusout.stop
      @update:model-value="markModelUpdated"
      @blur="handleBlur"
    >
      <template #dp-input="picker">
        <DatepickerControlInput
          :control-bindings="controlBindings"
          v-bind="datepickerInputBindings(picker)"
          input-mode="none"
          :placeholder="props.placeholder"
        />
      </template>
      <template #input-icon><Icon name="calendar" size="base" /></template>
    </Datepicker>
  </BaseInput>
</template>
