<script lang="ts">
type SelectValue<TMultiple extends boolean> = TMultiple extends true ? string[] : string

export interface SelectProps<TMultiple extends boolean = false> {
  modelValue?: SelectValue<NoInfer<TMultiple>>
  defaultValue?: SelectValue<NoInfer<TMultiple>>
  open?: boolean
  multiple?: boolean & TMultiple
  disabled?: boolean
  name?: string
  required?: boolean
}
</script>

<script setup lang="ts" generic="TMultiple extends boolean = false">
import { SelectRoot } from 'reka-ui'

defineProps<Omit<SelectProps<TMultiple>, 'modelValue' | 'open'>>()
const modelValue = defineModel<SelectValue<NoInfer<TMultiple>>, never, SelectValue<NoInfer<TMultiple>>, string | string[]>()
const open = defineModel<boolean | undefined>('open', { default: undefined })

function updateModelValue(value: string | string[]) {
  modelValue.value = value
}
</script>

<template>
  <SelectRoot
    v-slot="slotProps"
    :model-value="modelValue"
    v-model:open="open"
    :default-value="defaultValue"
    :multiple="multiple"
    :disabled="disabled"
    :name="name"
    :required="required"
    @update:model-value="updateModelValue"
  >
    <slot v-bind="slotProps" />
  </SelectRoot>
</template>
