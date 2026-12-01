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
const invalid = computed(() => Boolean(props.error || props.errorText))
const supporting = computed(() => props.errorText || props.supportingText)
const trigger = inject(selectTriggerKey)

function setTrigger(instance: unknown) {
  if (trigger) trigger.value = asHTMLElement(instance)
}
</script>

<template>
  <div data-slot="select-field" :data-variant="variant" :data-floated="Boolean(placeholder) || undefined" :data-invalid="invalid || undefined">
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
          ...(invalid ? { 'aria-invalid': true } : {}),
          'aria-describedby': [attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined,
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
                <svg data-slot="select-chevron" viewBox="0 -960 960 960" width="24" height="24" fill="currentColor">
                  <path data-slot="select-chevron-glyph" d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                </svg>
              </slot>
            </span>
          </button>
        </template>
      </SdkTrigger>
    </div>
    <div v-if="supporting" :id="supportingId" data-slot="select-supporting">{{ supporting }}</div>
  </div>
</template>
