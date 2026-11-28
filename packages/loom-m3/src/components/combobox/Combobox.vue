<script lang="ts">
import type { AcceptableValue } from 'reka-ui'

export interface ComboboxProps<T extends AcceptableValue = AcceptableValue> {
  modelValue?: T | T[]
  defaultValue?: T | T[]
  open?: boolean
  multiple?: boolean
  disabled?: boolean
  name?: string
  required?: boolean
  ignoreFilter?: boolean
  openOnFocus?: boolean
  openOnClick?: boolean
  resetSearchTermOnBlur?: boolean
  resetSearchTermOnSelect?: boolean
}
</script>

<script setup lang="ts" generic="T extends AcceptableValue = AcceptableValue">
import { ComboboxRoot } from 'reka-ui'

const props = withDefaults(defineProps<Omit<ComboboxProps<T>, 'modelValue' | 'open'>>(), {
  resetSearchTermOnBlur: true,
  resetSearchTermOnSelect: true,
})
const modelValue = defineModel<T | T[]>()
const open = defineModel<boolean | undefined>('open', { default: undefined })
</script>

<template>
  <ComboboxRoot v-slot="slotProps" v-bind="props" v-model="modelValue" v-model:open="open" data-slot="combobox">
    <slot v-bind="slotProps" />
  </ComboboxRoot>
</template>
