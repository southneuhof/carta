<script lang="ts">
import type { InjectionKey, Ref } from 'vue'
import type { ClassValue } from '../../lib/cn'
import type { FieldVariant } from '../../lib/field-classes'

export interface ComboboxAnchorProps {
  variant?: FieldVariant
  error?: boolean
  disabled?: boolean
  class?: ClassValue
}

export const comboboxFieldContext: InjectionKey<Readonly<Ref<{
  focused: boolean
  invalid: boolean
  disabled: boolean
}>>> = Symbol('comboboxField')
</script>

<script setup lang="ts">
import { ComboboxAnchor, injectComboboxRootContext } from 'reka-ui'
import { computed, provide, ref } from 'vue'
import { cn } from '../../lib/cn'
import { fieldContainer, fieldIndicator, fieldOutline, filledField } from '../../lib/field-classes'

const props = withDefaults(defineProps<ComboboxAnchorProps>(), { variant: 'outlined' })
const root = injectComboboxRootContext()
const focusWithin = ref(false)
const state = computed(() => ({
  focused: focusWithin.value || root.open.value,
  invalid: props.error,
  disabled: props.disabled || root.disabled.value,
}))
provide(comboboxFieldContext, state)

function handleFocusIn() {
  focusWithin.value = true
}

function handleFocusOut(event: FocusEvent) {
  if (event.currentTarget instanceof Element && event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
  focusWithin.value = false
}
</script>

<template>
  <ComboboxAnchor
    data-slot="combobox-anchor"
    :class="cn(fieldContainer, 'flex items-center gap-2 px-4', variant === 'filled' && filledField, props.class)"
    v-bind="{ onFocusin: handleFocusIn, onFocusout: handleFocusOut }"
  >
    <fieldset v-if="variant === 'outlined'" data-slot="combobox-outline" aria-hidden="true" :class="fieldOutline(state)" />
    <span v-else data-slot="combobox-indicator" aria-hidden="true" :class="fieldIndicator(state)" />
    <slot />
  </ComboboxAnchor>
</template>
