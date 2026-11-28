<script lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { FieldVariant } from '../../lib/field-classes'

export interface TextFieldProps {
  variant?: FieldVariant
  label?: string
  placeholder?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  prefix?: string
  suffix?: string
  maxLength?: number
  showCounter?: boolean
  type?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  id?: string
  name?: string
  autocomplete?: string
  inputClass?: ClassValue
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { cn } from '../../lib/cn'
import {
  fieldContainer, fieldControl, fieldIndicator, fieldLabel, fieldNotch, fieldOutline, fieldSupporting,
  fieldSupportingColor, filledField,
} from '../../lib/field-classes'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TextFieldProps>(), {
  variant: 'outlined',
  type: 'text',
})
const modelValue = defineModel<string>({ default: '' })
const uid = useId()
const inputId = computed(() => props.id ?? `text-field-${uid}`)
const supportingId = `text-field-${uid}-supporting`
const focused = ref(false)
const isInvalid = computed(() => Boolean(props.error || props.errorText))
const isFloated = computed(() => focused.value || modelValue.value.length > 0 || Boolean(props.placeholder) || Boolean(props.prefix))
const state = computed(() => ({ focused: focused.value, invalid: isInvalid.value, disabled: props.disabled }))
const supporting = computed(() => props.errorText || props.supportingText)
</script>

<template>
  <div data-slot="text-field" :class="cn(props.class)">
    <div data-slot="text-field-container" :class="cn(fieldContainer, 'flex items-center gap-2 px-4', variant === 'filled' && filledField)">
      <fieldset v-if="variant === 'outlined'" data-slot="text-field-outline" aria-hidden="true" :class="fieldOutline(state)">
        <legend data-slot="text-field-notch" :class="fieldNotch(Boolean(label) && isFloated)">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="text-field-indicator" aria-hidden="true" :class="fieldIndicator(state)" />
      <label
        v-if="label"
        :for="inputId"
        data-slot="text-field-label"
        :class="cn(fieldLabel({ ...state, variant, floated: isFloated, leading: Boolean($slots.leading) }), $slots.trailing && !isFloated && 'pe-8')"
      >{{ label }}</label>
      <span v-if="$slots.leading" data-slot="text-field-leading" class="inline-flex shrink-0 text-on-surface-variant [&>svg]:size-6">
        <slot name="leading" />
      </span>
      <div data-slot="text-field-content" :class="cn('flex min-w-0 flex-1 items-center gap-1', label && variant === 'filled' && 'pt-4')">
        <span v-if="prefix" data-slot="text-field-prefix" class="m3-body-large text-on-surface-variant">{{ prefix }}</span>
        <input
          v-bind="{ ...$attrs, ...(isInvalid ? { 'aria-invalid': true } : {}) }"
          :id="inputId"
          v-model="modelValue"
          data-slot="text-field-input"
          :class="cn(fieldControl, inputClass)"
          :type="type"
          :name="name"
          :autocomplete="autocomplete"
          :placeholder="placeholder"
          :maxlength="maxLength"
          :disabled="disabled"
          :readonly="readonly"
          :required="required"
          :aria-describedby="[$attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined"
          @focus="focused = true"
          @blur="focused = false"
        >
        <span v-if="suffix" v-show="!label || isFloated" data-slot="text-field-suffix" class="m3-body-large text-on-surface-variant">{{ suffix }}</span>
      </div>
      <span v-if="$slots.trailing" data-slot="text-field-trailing" class="inline-flex shrink-0 text-on-surface-variant [&>svg]:size-6">
        <slot name="trailing" />
      </span>
    </div>
    <div v-if="supporting || (showCounter && maxLength !== undefined)" data-slot="text-field-supporting-row" :class="fieldSupporting">
      <span v-if="supporting" :id="supportingId" data-slot="text-field-supporting" :class="fieldSupportingColor(state)">{{ supporting }}</span>
      <span v-if="showCounter && maxLength !== undefined" data-slot="text-field-counter" :class="cn('ms-auto tabular-nums', fieldSupportingColor(state))">
        {{ modelValue.length }}/{{ maxLength }}
      </span>
    </div>
  </div>
</template>
