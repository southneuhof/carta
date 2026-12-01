<script lang="ts">
import type { ClassValue, FieldVariant } from '@southneuhof/loom-m3-core'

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
import { formatFieldCounter, resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { computed, ref, useAttrs, useId } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TextFieldProps>(), {
  variant: 'outlined',
  type: 'text',
})
const modelValue = defineModel<string>({ default: '' })
const attrs = useAttrs()
const uid = useId()
const inputId = computed(() => props.id ?? `text-field-${uid}`)
const supportingId = `text-field-${uid}-supporting`
const focused = ref(false)
const field = computed(() => resolveFieldState({
  supportingText: props.supportingText,
  errorText: props.errorText,
  error: props.error,
  ariaInvalid: attrs['aria-invalid'],
  ariaDescribedBy: attrs['aria-describedby'],
  supportingId,
  placeholder: props.placeholder,
  value: modelValue.value,
  focused: focused.value,
  prefix: props.prefix,
}))
</script>

<template>
  <div
    data-slot="text-field"
    :data-variant="variant"
    :data-disabled="disabled || undefined"
    :data-invalid="field.invalid || undefined"
    :data-focused="focused || undefined"
    :data-floated="field.floated || undefined"
    :class="cn(props.class)"
  >
    <div data-slot="text-field-container">
      <fieldset v-if="variant === 'outlined'" data-slot="text-field-outline" aria-hidden="true">
        <legend data-slot="text-field-notch">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="text-field-indicator" aria-hidden="true" />
      <label
        v-if="label"
        :for="inputId"
        data-slot="text-field-label"
      >{{ label }}</label>
      <span v-if="$slots.leading" data-slot="text-field-leading">
        <slot name="leading" />
      </span>
      <div data-slot="text-field-content">
        <span v-if="prefix" data-slot="text-field-prefix">{{ prefix }}</span>
        <input
          v-bind="$attrs"
          :aria-invalid="field.ariaInvalid"
          :id="inputId"
          v-model="modelValue"
          data-slot="text-field-input"
          :class="cn(inputClass)"
          :type="type"
          :name="name"
          :autocomplete="autocomplete"
          :placeholder="placeholder"
          :maxlength="maxLength"
          :disabled="disabled"
          :readonly="readonly"
          :required="required"
          :aria-describedby="field.describedBy"
          @focus="focused = true"
          @blur="focused = false"
        >
        <span v-if="suffix" v-show="!label || field.floated" data-slot="text-field-suffix">{{ suffix }}</span>
      </div>
      <span v-if="$slots.trailing" data-slot="text-field-trailing">
        <slot name="trailing" />
      </span>
    </div>
    <div v-if="field.supporting || (showCounter && maxLength !== undefined)" data-slot="text-field-supporting-row">
      <span v-if="field.supporting" :id="supportingId" data-slot="text-field-supporting">{{ field.supporting }}</span>
      <span v-if="showCounter && maxLength !== undefined" data-slot="text-field-counter">
        {{ formatFieldCounter(modelValue.length, maxLength, '/') }}
      </span>
    </div>
  </div>
</template>
