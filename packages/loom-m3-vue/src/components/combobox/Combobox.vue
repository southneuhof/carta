<script lang="ts">
import type { ComboboxValue } from './context'

type ComboboxModel<T, TMultiple extends boolean> = TMultiple extends true ? T[] : T | null

export interface ComboboxProps<T extends ComboboxValue = ComboboxValue, TMultiple extends boolean = boolean> {
  modelValue?: ComboboxModel<T, NoInfer<TMultiple>>
  defaultValue?: ComboboxModel<T, NoInfer<TMultiple>>
  open?: boolean
  multiple?: boolean & TMultiple
  disabled?: boolean
  name?: string
  required?: boolean
  ignoreFilter?: boolean
  openOnFocus?: boolean
  openOnClick?: boolean
  resetSearchTermOnBlur?: boolean
  resetSearchTermOnSelect?: boolean
  resetModelValueOnClear?: boolean
}
</script>

<script setup lang="ts" generic="T extends ComboboxValue = ComboboxValue, TMultiple extends boolean = false">
import { Combobox as ComboboxRoot, createComboboxController } from '@ui-sdk/vue/combobox'
import type { ChangeDetails, TextChangeDetails } from '@ui-sdk/core'
import type { ComboboxOpenChangeReason, ComboboxQueryChangeReason, ComboboxValueChangeReason } from '@ui-sdk/core/combobox'
import { computed, provide, ref, shallowRef, toRaw } from 'vue'
import { provideOptionSelection } from '../../lib/option-selection'
import { comboboxItemsKey, comboboxKey, type ComboboxContext } from './context'

defineOptions({ inheritAttrs: false })
const SdkCombobox = ComboboxRoot<T, boolean>
const props = withDefaults(defineProps<ComboboxProps<T, TMultiple>>(), {
  open: undefined,
  resetSearchTermOnBlur: true,
  resetSearchTermOnSelect: true,
})
const emit = defineEmits<{
  'update:modelValue': [value: ComboboxModel<T, NoInfer<TMultiple>>]
  'update:open': [open: boolean]
}>()
const initialValue = shallowRef(props.defaultValue)
const openByUser = ref(false)
const value = computed(() => props.modelValue === undefined ? initialValue.value : props.modelValue)
const controller = createComboboxController<T, boolean>()
const selection = provideOptionSelection(comboboxItemsKey)
const query: ComboboxContext['query'] = shallowRef()
const context: ComboboxContext = {
  anchor: shallowRef(null),
  input: shallowRef(null),
  openOnFocus: () => props.openOnFocus,
  openOnClick: () => props.openOnClick,
  disabled: () => props.disabled,
  openList: event => { controller.setOpen(true, { reason: 'trigger-press', event }) },
  clearSearch: () => {
    if (props.resetModelValueOnClear) controller.clear({ reason: 'clear-press' })
    else controller.setQuery('', { reason: 'clear-press' })
    controller.focus()
  },
  query,
}
provide(comboboxKey, context)

function sameItem(item: T, choice: T) {
  return Object.is(toRaw(item), toRaw(choice))
}

function select(next: T | T[] | null, details: ChangeDetails<ComboboxValueChangeReason>) {
  if (details.reason === 'item-press' && !selection.select(value.value, next, details.event)) details.cancel()
}

function changeOpen(next: boolean, details: ChangeDetails<ComboboxOpenChangeReason>) {
  if (next || details.reason !== 'item-press') return
  if (selection.wasPrevented(details.event)
    || (!props.multiple && !selection.select(value.value, value.value ?? null, details.event))) {
    details.cancel()
  }
}

function changeQuery(next: string, details: TextChangeDetails<ComboboxQueryChangeReason>) {
  if (details.reason === 'item-press' && !props.resetSearchTermOnSelect) {
    details.cancel()
    return
  }
  if (!props.resetSearchTermOnBlur && ['outside-press', 'focus-out', 'window-blur', 'escape-key', 'anchor-hidden'].includes(details.reason)) {
    details.cancel()
    return
  }

  const selected = controller.getValue()
  if (!props.multiple && !Array.isArray(selected) && details.reason !== 'input-change' && details.reason !== 'clear-press') {
    const displayed = query.value?.displayValue(selected)
    if (displayed !== undefined && displayed !== next) {
      details.cancel()
      controller.setQuery(displayed)
      return
    }
  }
  query.value?.update(next)
}

function matchesModel<Multiple extends boolean>(
  next: T | T[] | null,
  multiple: Multiple | undefined,
): next is ComboboxModel<T, NoInfer<Multiple>> {
  return Array.isArray(next) === Boolean(multiple)
}

function updateValue(next: T | T[] | null) {
  if (!matchesModel(next, props.multiple)) return
  initialValue.value = next
  emit('update:modelValue', next)
}

function updateOpen(next: boolean) {
  openByUser.value = next
  emit('update:open', next)
}
</script>

<template>
  <SdkCombobox
    :model-value="value"
    :open="open"
    @update:open="updateOpen"
    :multiple="multiple"
    :disabled="disabled"
    :name="name"
    :required="required"
    :filter="ignoreFilter ? false : undefined"
    :controller="controller"
    :query="query?.value()"
    :is-item-equal-to-value="sameItem"
    auto-highlight
    presentation="popover"
    @query-change="changeQuery"
    @value-change="select"
    @open-change="changeOpen"
    @update:model-value="updateValue"
  >
    <div v-bind="$attrs" data-slot="combobox">
      <slot :model-value="value" :open="open ?? openByUser" />
    </div>
  </SdkCombobox>
</template>
