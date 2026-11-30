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
import { Select as SelectRoot } from '@ui-sdk/vue/select'
import type { ChangeDetails } from '@ui-sdk/core'
import type { SelectOpenChangeReason, SelectValueChangeReason } from '@ui-sdk/core/select'
import { computed, provide, ref, shallowRef } from 'vue'
import { provideOptionSelection } from '../../lib/option-selection'
import { selectItemsKey, selectTriggerKey } from './context'

const SdkSelect = SelectRoot<string, boolean>
const props = withDefaults(defineProps<SelectProps<TMultiple>>(), { open: undefined })
const emit = defineEmits<{
  'update:modelValue': [value: SelectValue<NoInfer<TMultiple>>]
  'update:open': [open: boolean]
}>()
const selection = provideOptionSelection(selectItemsKey)
const initialValue = shallowRef(props.defaultValue)
const openByUser = ref(false)
const value = computed(() => props.modelValue ?? initialValue.value)
provide(selectTriggerKey, shallowRef(null))

function isSelectValue<Multiple extends boolean>(
  next: string | string[],
  multiple: Multiple | undefined,
): next is SelectValue<NoInfer<Multiple>> {
  return Array.isArray(next) === Boolean(multiple)
}

function select(next: string | string[] | null, details: ChangeDetails<SelectValueChangeReason>) {
  if (details.reason === 'item-press' && !selection.select(value.value, next, details.event)) details.cancel()
}

function changeOpen(next: boolean, details: ChangeDetails<SelectOpenChangeReason>) {
  if (next || details.reason !== 'item-press') return
  if (selection.wasPrevented(details.event)
    || (!props.multiple && !selection.select(value.value, value.value ?? null, details.event))) {
    details.cancel()
  }
}

function updateValue(next: string | string[] | null) {
  if (next === null || !isSelectValue(next, props.multiple)) return
  initialValue.value = next
  emit('update:modelValue', next)
}
function updateOpen(next: boolean) {
  openByUser.value = next
  emit('update:open', next)
}
</script>

<template>
  <SdkSelect
    :model-value="value"
    :open="open"
    @update:open="updateOpen"
    :multiple="multiple"
    :disabled="disabled"
    :name="name"
    :required="required"
    presentation="popover"
    @value-change="select"
    @open-change="changeOpen"
    @update:model-value="updateValue"
  >
    <slot :model-value="value" :open="open ?? openByUser" />
  </SdkSelect>
</template>
