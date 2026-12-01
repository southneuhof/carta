<script lang="ts">
import type { ClassValue, FieldVariant } from '@southneuhof/loom-m3-core'

export interface SelectTriggerProps {
  variant?: FieldVariant
  label?: string
  placeholder?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectTrigger as SdkTrigger } from '@ui-sdk/vue/select'
import { computed, inject, useAttrs, useId } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import SelectValue from './SelectValue.vue'
import { selectTriggerKey } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SelectTriggerProps>(), { variant: 'outlined' })
const attrs = useAttrs()
const id = useId()
const labelId = `select-${id}-label`
const supportingId = `select-${id}-supporting`
const field = computed(() => resolveFieldState({
  supportingText: props.supportingText,
  errorText: props.errorText,
  error: props.error,
  ariaInvalid: attrs['aria-invalid'],
  ariaDescribedBy: attrs['aria-describedby'],
  supportingId,
  placeholder: props.placeholder,
}))
const trigger = inject(selectTriggerKey)

function setTrigger(instance: unknown) {
  if (trigger) trigger.value = asHTMLElement(instance)
}
</script>

<template>
  <div data-slot="select-field" :data-variant="variant" :data-floated="field.floated || undefined" :data-invalid="field.invalid || undefined">
    <div data-slot="select-trigger-container">
      <fieldset v-if="variant === 'outlined'" data-slot="select-outline" aria-hidden="true">
        <legend data-slot="select-notch">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="select-indicator" aria-hidden="true" />
      <label v-if="label" :id="labelId" :for="String(attrs.id ?? id)" data-slot="select-label-field">{{ label }}</label>
      <SdkTrigger
        v-bind="{
          ...attrs,
          id: String(attrs.id ?? id),
          'aria-labelledby': typeof attrs['aria-labelledby'] === 'string' ? attrs['aria-labelledby'] : attrs['aria-label'] ? undefined : label ? labelId : undefined,
          'aria-invalid': field.ariaInvalid,
          'aria-describedby': field.describedBy,
        }"
        :disabled="disabled || undefined"
        :class="cn(props.class)"
        data-slot="select-trigger"
      >
        <template #render="{ props: bindings }">
          <button v-bind="bindings" :ref="setTrigger" data-slot="select-trigger">
            <slot><SelectValue :placeholder="placeholder" /></slot>
            <span data-slot="select-trigger-icon" aria-hidden="true">
              <slot name="trailing-icon">
                <svg v-bind="chevronDown.svg" data-slot="select-chevron" width="24" height="24">
                  <path v-bind="chevronDown.path" data-slot="select-chevron-glyph" />
                </svg>
              </slot>
            </span>
          </button>
        </template>
      </SdkTrigger>
    </div>
    <div v-if="field.supporting" :id="supportingId" data-slot="select-supporting">{{ field.supporting }}</div>
  </div>
</template>
