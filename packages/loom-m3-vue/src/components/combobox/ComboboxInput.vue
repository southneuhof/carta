<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { ComboboxValue } from './context'

export interface ComboboxInputProps {
  modelValue?: string
  autoFocus?: boolean
  'aria-label'?: string
  ariaLabel?: string
  disabled?: boolean
  displayValue?: (value: ComboboxValue) => string
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxInput as SdkInput } from '@ui-sdk/vue/combobox'
import { computed, inject, onMounted, onScopeDispose } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import Primitive from '../../lib/Primitive.vue'
import { comboboxFieldKey, comboboxKey } from './context'

defineOptions({ inheritAttrs: false })
const props = defineProps<ComboboxInputProps>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const root = inject(comboboxKey)
const field = inject(comboboxFieldKey)
const disabled = computed(() => props.disabled || field?.value.disabled || root?.disabled())
const query = {
  value: () => props.modelValue,
  update: (value: string) => emit('update:modelValue', value),
  displayValue: (value: ComboboxValue) => props.displayValue?.(value),
}

if (root) root.query.value = query
onScopeDispose(() => {
  if (root?.query.value === query) root.query.value = undefined
})

onMounted(() => {
  if (props.autoFocus) root?.input.value?.focus()
})

function setInput(instance: unknown) {
  if (root) root.input.value = asHTMLElement(instance)
}

function onFocus(event: FocusEvent) {
  if (!disabled.value && root?.openOnFocus()) root.openList(event)
}

function onClick(event: MouseEvent) {
  if (!disabled.value && root?.openOnClick()) root.openList(event)
}
</script>

<template>
  <SdkInput
    v-bind="{ ...$attrs, ...(field?.invalid ? { 'aria-invalid': true } : {}) }"
    :aria-label="ariaLabel"
    :disabled="disabled || undefined"
    :class="cn(props.class)"
    @focus="onFocus"
    @click="onClick"
    data-slot="combobox-input"
  >
    <template #render="{ props: bindings }">
      <Primitive :ref="setInput" v-bind="bindings" :as="as ?? 'input'" :as-child="asChild" data-slot="combobox-input">
        <slot :model-value="typeof bindings.value === 'string' ? bindings.value : ''" />
      </Primitive>
    </template>
  </SdkInput>
</template>
