<script lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { FieldVariant } from '../../lib/field-classes'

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
import { injectSelectRootContext, SelectTrigger } from 'reka-ui'
import { computed, ref, useId } from 'vue'
import { cn } from '../../lib/cn'
import {
  fastSpatial, fieldContainer, fieldIndicator, fieldLabel, fieldNotch, fieldOutline, fieldSupporting,
  fieldSupportingColor, filledField,
} from '../../lib/field-classes'
import SelectValue from './SelectValue.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SelectTriggerProps>(), { variant: 'outlined' })
const root = injectSelectRootContext()
const uid = useId()
const triggerId = `select-${uid}`
const labelId = `select-${uid}-label`
const supportingId = `select-${uid}-supporting`
const focused = ref(false)
const isInvalid = computed(() => Boolean(props.error || props.errorText))
const isFocused = computed(() => focused.value || root.open.value)
const isFloated = computed(() => isFocused.value || !root.isEmptyModelValue.value || Boolean(props.placeholder))
const isDisabled = computed(() => props.disabled || Boolean(root.disabled?.value))
const state = computed(() => ({ focused: isFocused.value, invalid: isInvalid.value, disabled: isDisabled.value }))
const supporting = computed(() => props.errorText || props.supportingText)
</script>

<template>
  <div data-slot="select-field">
    <div
      data-slot="select-trigger-container"
      :class="cn(fieldContainer, variant === 'filled' && filledField)"
      @focusin="focused = true"
      @focusout="focused = false"
    >
      <fieldset v-if="variant === 'outlined'" data-slot="select-outline" aria-hidden="true" :class="fieldOutline(state)">
        <legend data-slot="select-notch" :class="fieldNotch(Boolean(label) && isFloated)">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="select-indicator" aria-hidden="true" :class="fieldIndicator(state)" />
      <label
        v-if="label"
        :id="labelId"
        :for="String($attrs.id ?? triggerId)"
        data-slot="select-label-field"
        :class="fieldLabel({ ...state, variant, floated: isFloated })"
      >{{ label }}</label>
      <SelectTrigger
        v-bind="{
          ...$attrs,
          id: String($attrs.id ?? triggerId),
          'aria-labelledby': $attrs['aria-labelledby'] ?? ($attrs['aria-label'] ? undefined : label ? labelId : undefined),
          'aria-invalid': isInvalid ? true : $attrs['aria-invalid'],
          'aria-describedby': [$attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined,
        }"
        :disabled="isDisabled"
        data-slot="select-trigger"
        :class="cn(
          'group/select flex min-h-14 w-full items-center justify-between gap-2 px-4 text-start m3-body-large text-on-surface outline-none enabled:cursor-pointer disabled:text-on-surface/38 data-[placeholder]:text-on-surface-variant',
          label && variant === 'filled' && 'pt-4',
          label && !isFloated && '[&_[data-slot=select-value][data-placeholder]]:invisible',
          props.class,
        )"
      >
        <slot><SelectValue :placeholder="placeholder" /></slot>
        <span
          data-slot="select-trigger-icon"
          aria-hidden="true"
          :class="cn('inline-flex shrink-0 transition-[rotate] group-data-[state=open]/select:rotate-180 [&>svg]:size-6', fastSpatial)"
        >
          <slot name="trailing-icon">
            <svg data-slot="select-chevron" viewBox="0 -960 960 960" width="24" height="24" fill="currentColor">
              <path data-slot="select-chevron-glyph" d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
            </svg>
          </slot>
        </span>
      </SelectTrigger>
    </div>
    <div v-if="supporting" :id="supportingId" data-slot="select-supporting" :class="cn(fieldSupporting, fieldSupportingColor(state))">{{ supporting }}</div>
  </div>
</template>
